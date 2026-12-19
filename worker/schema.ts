let ready: Promise<unknown> | null = null;

/** Idempotent schema setup, run once per isolate. */
export function ensureSchema(db: D1Database) {
  ready ??= db
    .batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        google_sub TEXT NOT NULL UNIQUE,
        nickname TEXT UNIQUE COLLATE NOCASE,
        created_at INTEGER NOT NULL)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        expires_at INTEGER NOT NULL)`),
      db.prepare(`CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        at INTEGER NOT NULL,
        wpm REAL NOT NULL,
        raw_wpm REAL NOT NULL,
        accuracy REAL NOT NULL,
        duration INTEGER NOT NULL,
        source TEXT NOT NULL,
        topic TEXT,
        UNIQUE (user_id, at))`),
      db.prepare(`CREATE TABLE IF NOT EXISTS leaderboard (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        wpm REAL NOT NULL,
        accuracy REAL NOT NULL,
        duration INTEGER NOT NULL,
        created_at INTEGER NOT NULL)`),
      db.prepare(`CREATE INDEX IF NOT EXISTS idx_leaderboard_duration ON leaderboard (duration, wpm DESC)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS topic_words (
        topic TEXT PRIMARY KEY,
        words TEXT NOT NULL,
        created_at INTEGER NOT NULL)`),
    ])
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}
