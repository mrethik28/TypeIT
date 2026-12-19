import {
  isDuration, normalizeTopic, TOPIC_PATTERN,
  type HistoryEntry, type LeaderboardEntry, type PublicUser,
} from "../src/core/shared";
import { fetchTopicWords } from "./gemini";
import { verifyGoogleIdToken } from "./google";
import { clientIp, json, readJson, sameOrigin } from "./http";
import { ensureSchema } from "./schema";
import { clearSessionCookie, createSession, currentUser, destroySession, type SessionUser } from "./session";
import { parseHistory, parseNickname, parseScore } from "./validate";

const TOPIC_CACHE_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_TOPIC_WORDS = 20;

const publicUser = (u: SessionUser): PublicUser => ({ nickname: u.nickname });
const unauthorized = () => json({ error: "Sign in first." }, 401);

// ---------- words ----------

async function getWords(req: Request, env: Env) {
  const topic = normalizeTopic(new URL(req.url).searchParams.get("topic") ?? "");
  if (!TOPIC_PATTERN.test(topic)) return json({ error: "Topic must be 2–40 plain characters." }, 400);

  const cached = await env.DB.prepare("SELECT words, created_at FROM topic_words WHERE topic = ?")
    .bind(topic)
    .first<{ words: string; created_at: number }>();
  if (cached && Date.now() - cached.created_at < TOPIC_CACHE_MS) {
    return json({ topic, words: JSON.parse(cached.words), cached: true });
  }

  const { success } = await env.WORDS_LIMITER.limit({ key: clientIp(req) });
  if (!success) return json({ error: "Too many topics, slow down." }, 429);
  if (!env.GEMINI_API_KEY) return json({ error: "Topic words are not configured on this server." }, 503);

  let words: string[];
  try {
    words = await fetchTopicWords(topic, env.GEMINI_API_KEY, env.GEMINI_MODEL);
  } catch (e) {
    console.error("gemini failed", e);
    return json({ error: "The word generator is having a moment." }, 502);
  }
  if (words.length < MIN_TOPIC_WORDS) return json({ error: "Couldn't find enough words for that topic." }, 422);

  await env.DB.prepare("INSERT OR REPLACE INTO topic_words (topic, words, created_at) VALUES (?, ?, ?)")
    .bind(topic, JSON.stringify(words), Date.now())
    .run();
  return json({ topic, words, cached: false });
}

// ---------- auth ----------

async function getMe(req: Request, env: Env) {
  const user = await currentUser(req, env.DB);
  return json({ user: user && publicUser(user), googleClientId: env.GOOGLE_CLIENT_ID || null });
}

async function postGoogleLogin(req: Request, env: Env) {
  if (!env.GOOGLE_CLIENT_ID) return json({ error: "Sign-in is not configured on this server." }, 503);
  const { success } = await env.AUTH_LIMITER.limit({ key: clientIp(req) });
  if (!success) return json({ error: "Too many sign-in attempts. Try again in a minute." }, 429);

  const credential = ((await readJson(req)) as { credential?: unknown } | undefined)?.credential;
  if (typeof credential !== "string" || credential.length > 4096) return json({ error: "Missing credential." }, 400);

  let sub: string;
  try {
    ({ sub } = await verifyGoogleIdToken(credential, env.GOOGLE_CLIENT_ID));
  } catch (e) {
    console.warn("google token rejected", (e as Error).message);
    return json({ error: "Google sign-in could not be verified." }, 401);
  }

  // Only Google's opaque account id is stored. No email, name or photo.
  await env.DB.prepare("INSERT INTO users (google_sub, created_at) VALUES (?, ?) ON CONFLICT (google_sub) DO NOTHING")
    .bind(sub, Date.now())
    .run();
  const user = await env.DB.prepare("SELECT id, nickname FROM users WHERE google_sub = ?").bind(sub).first<SessionUser>();
  if (!user) return json({ error: "Server error" }, 500);
  const cookie = await createSession(req, env.DB, user.id);
  return json({ user: publicUser(user) }, 200, { "set-cookie": cookie });
}

async function postLogout(req: Request, env: Env) {
  await destroySession(req, env.DB);
  return json({ ok: true }, 200, { "set-cookie": clearSessionCookie(req) });
}

async function putMe(req: Request, env: Env, user: SessionUser) {
  const name = parseNickname(((await readJson(req)) as { nickname?: unknown } | undefined)?.nickname);
  if (typeof name !== "string") return json(name, 400);
  try {
    await env.DB.prepare("UPDATE users SET nickname = ? WHERE id = ?").bind(name, user.id).run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) return json({ error: "That name is taken. Be more original, dear." }, 409);
    throw e;
  }
  return json({ user: { nickname: name } satisfies PublicUser });
}

async function deleteMe(req: Request, env: Env, user: SessionUser) {
  await env.DB.batch(
    ["leaderboard", "results", "sessions"].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(user.id))
      .concat(env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id)),
  );
  return json({ ok: true }, 200, { "set-cookie": clearSessionCookie(req) });
}

// ---------- history ----------

async function getHistory(env: Env, user: SessionUser) {
  const { results } = await env.DB.prepare(
    `SELECT at, wpm, raw_wpm AS rawWpm, accuracy, duration, source, topic FROM results
     WHERE user_id = ? ORDER BY at DESC LIMIT 1000`,
  )
    .bind(user.id)
    .all<HistoryEntry & { topic: string | null }>();
  const entries = results.reverse().map(({ topic, ...e }) => (topic ? { ...e, topic } : e));
  return json({ entries });
}

async function postHistory(req: Request, env: Env, user: SessionUser) {
  const entries = parseHistory(await readJson(req));
  if (typeof entries === "string") return json({ error: entries }, 400);
  if (entries.length) {
    const stmt = env.DB.prepare(
      `INSERT OR IGNORE INTO results (user_id, at, wpm, raw_wpm, accuracy, duration, source, topic)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    await env.DB.batch(
      entries.map((e) => stmt.bind(user.id, e.at, e.wpm, e.rawWpm, e.accuracy, e.duration, e.source, e.topic ?? null)),
    );
  }
  return json({ saved: entries.length });
}

async function deleteHistory(env: Env, user: SessionUser) {
  await env.DB.prepare("DELETE FROM results WHERE user_id = ?").bind(user.id).run();
  return json({ ok: true });
}

// ---------- leaderboard ----------

async function getLeaderboard(req: Request, env: Env) {
  const duration = Number(new URL(req.url).searchParams.get("duration") ?? 60);
  if (!isDuration(duration)) return json({ error: "Invalid duration." }, 400);
  // SQLite returns the other columns from the row that holds MAX(wpm).
  const { results } = await env.DB.prepare(
    `SELECT u.nickname AS nickname, MAX(l.wpm) AS wpm, l.accuracy AS accuracy, l.created_at AS created_at
     FROM leaderboard l JOIN users u ON u.id = l.user_id
     WHERE l.duration = ? AND u.nickname IS NOT NULL
     GROUP BY l.user_id ORDER BY wpm DESC LIMIT 25`,
  )
    .bind(duration)
    .all<LeaderboardEntry>();
  return json({ duration, entries: results });
}

async function postScore(req: Request, env: Env, user: SessionUser) {
  if (!user.nickname) return json({ error: "Choose a leaderboard name first." }, 409);
  const { success } = await env.SCORES_LIMITER.limit({ key: `u${user.id}` });
  if (!success) return json({ error: "Easy there. Try again in a minute." }, 429);
  const score = parseScore(await readJson(req));
  if (typeof score === "string") return json({ error: score }, 400);
  await env.DB.prepare("INSERT INTO leaderboard (user_id, wpm, accuracy, duration, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(user.id, score.wpm, score.accuracy, score.duration, Date.now())
    .run();
  return json({ ok: true }, 201);
}

// ---------- router ----------

type Handler = (req: Request, env: Env) => Promise<Response>;
type AuthedHandler = (req: Request, env: Env, user: SessionUser) => Promise<Response>;

const authed =
  (h: AuthedHandler): Handler =>
  async (req, env) => {
    const user = await currentUser(req, env.DB);
    return user ? h(req, env, user) : unauthorized();
  };

const ROUTES: Record<string, Partial<Record<string, Handler>>> = {
  "/api/words": { GET: getWords },
  "/api/me": {
    GET: getMe,
    PUT: authed(putMe),
    DELETE: authed(deleteMe),
  },
  "/api/auth/google": { POST: postGoogleLogin },
  "/api/auth/logout": { POST: postLogout },
  "/api/history": {
    GET: authed((_r, env, u) => getHistory(env, u)),
    POST: authed(postHistory),
    DELETE: authed((_r, env, u) => deleteHistory(env, u)),
  },
  "/api/leaderboard": { GET: getLeaderboard },
  "/api/scores": { POST: authed(postScore) },
};

export default {
  async fetch(req, env) {
    const route = ROUTES[new URL(req.url).pathname];
    if (!route) return json({ error: "Not found" }, 404);
    const handler = route[req.method];
    if (!handler) return json({ error: "Method not allowed" }, 405, { allow: Object.keys(route).join(", ") });
    if (req.method !== "GET" && !sameOrigin(req)) return json({ error: "Cross-site request refused." }, 403);
    try {
      await ensureSchema(env.DB);
      return await handler(req, env);
    } catch (e) {
      console.error(e);
      return json({ error: "Server error" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
