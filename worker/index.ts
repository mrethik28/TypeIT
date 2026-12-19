import { isDuration, normalizeTopic, TOPIC_PATTERN, type LeaderboardEntry } from "../src/core/shared";
import { fetchTopicWords } from "./gemini";
import { parseScore } from "./validate";

const TOPIC_CACHE_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_TOPIC_WORDS = 20;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

let schemaReady: Promise<unknown> | null = null;
function ensureSchema(db: D1Database) {
  schemaReady ??= db
    .batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nickname TEXT NOT NULL,
        wpm REAL NOT NULL,
        accuracy REAL NOT NULL,
        duration INTEGER NOT NULL,
        created_at INTEGER NOT NULL)`),
      db.prepare(`CREATE INDEX IF NOT EXISTS idx_scores_duration_wpm ON scores (duration, wpm DESC)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS topic_words (
        topic TEXT PRIMARY KEY,
        words TEXT NOT NULL,
        created_at INTEGER NOT NULL)`),
    ])
    .catch((e) => {
      schemaReady = null;
      throw e;
    });
  return schemaReady;
}

const clientIp = (req: Request) => req.headers.get("cf-connecting-ip") ?? "local";

async function handleWords(req: Request, env: Env): Promise<Response> {
  const topic = normalizeTopic(new URL(req.url).searchParams.get("topic") ?? "");
  if (!TOPIC_PATTERN.test(topic)) return json({ error: "Topic must be 2–40 plain characters." }, 400);

  await ensureSchema(env.DB);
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

async function handleLeaderboard(req: Request, env: Env): Promise<Response> {
  const duration = Number(new URL(req.url).searchParams.get("duration") ?? 60);
  if (!isDuration(duration)) return json({ error: "Invalid duration." }, 400);
  await ensureSchema(env.DB);
  // SQLite returns the other columns from the row that holds MAX(wpm).
  const { results } = await env.DB.prepare(
    `SELECT nickname, MAX(wpm) AS wpm, accuracy, created_at FROM scores
     WHERE duration = ? GROUP BY lower(nickname) ORDER BY wpm DESC LIMIT 25`,
  )
    .bind(duration)
    .all<LeaderboardEntry>();
  return json({ duration, entries: results });
}

async function handleSubmit(req: Request, env: Env): Promise<Response> {
  const { success } = await env.SCORES_LIMITER.limit({ key: clientIp(req) });
  if (!success) return json({ error: "Easy there. Try again in a minute." }, 429);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }
  const score = parseScore(body);
  if (typeof score === "string") return json({ error: score }, 400);
  await ensureSchema(env.DB);
  await env.DB.prepare("INSERT INTO scores (nickname, wpm, accuracy, duration, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(score.nickname, score.wpm, score.accuracy, score.duration, Date.now())
    .run();
  return json({ ok: true }, 201);
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    try {
      if (pathname === "/api/words" && req.method === "GET") return await handleWords(req, env);
      if (pathname === "/api/leaderboard" && req.method === "GET") return await handleLeaderboard(req, env);
      if (pathname === "/api/scores" && req.method === "POST") return await handleSubmit(req, env);
      return json({ error: "Not found" }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: "Server error" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
