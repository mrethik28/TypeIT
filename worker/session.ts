import { ensureSchema } from "./schema";

const SESSION_DAYS = 30;
const COOKIE = "gt_session";

export interface SessionUser {
  id: number;
  nickname: string | null;
}

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Only a hash of the token is stored, so a database leak can't be replayed as sessions. */
export async function hashToken(token: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
}

function readCookie(req: Request, name: string): string | null {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

function cookieAttrs(req: Request, maxAge: number) {
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export async function createSession(req: Request, db: D1Database, userId: number): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = toHex(bytes.buffer);
  const now = Date.now();
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE user_id = ? AND expires_at < ?").bind(userId, now),
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(await hashToken(token), userId, now + SESSION_DAYS * 86_400_000),
  ]);
  return `${COOKIE}=${token}; ${cookieAttrs(req, SESSION_DAYS * 86_400)}`;
}

export function clearSessionCookie(req: Request): string {
  return `${COOKIE}=; ${cookieAttrs(req, 0)}`;
}

export async function currentUser(req: Request, db: D1Database): Promise<SessionUser | null> {
  const token = readCookie(req, COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  await ensureSchema(db);
  return db
    .prepare(
      `SELECT u.id, u.nickname FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(await hashToken(token), Date.now())
    .first<SessionUser>();
}

export async function destroySession(req: Request, db: D1Database) {
  const token = readCookie(req, COOKIE);
  if (token) await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await hashToken(token)).run();
}
