// Constants and validators shared by the browser app and the Worker.

export const DURATIONS = [30, 60, 120, 180] as const;
export type Duration = (typeof DURATIONS)[number];

export const MAX_WPM = 300;
export const NICKNAME_PATTERN = /^[A-Za-z0-9 _-]{2,20}$/;
export const TOPIC_PATTERN = /^[A-Za-z0-9 ,'&-]{2,40}$/;

export function isDuration(n: unknown): n is Duration {
  return typeof n === "number" && (DURATIONS as readonly number[]).includes(n);
}

export function normalizeTopic(topic: string): string {
  return topic.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Keep only plain lowercase a–z words of a typeable length, de-duplicated. */
export function sanitizeWords(input: unknown, minLen = 2, maxLen = 12): string[] {
  if (!Array.isArray(input)) return [];
  const out = new Set<string>();
  for (const raw of input) {
    if (typeof raw !== "string") continue;
    const w = raw.trim().toLowerCase();
    if (w.length >= minLen && w.length <= maxLen && /^[a-z]+$/.test(w)) out.add(w);
  }
  return [...out];
}

export interface LeaderboardEntry {
  nickname: string;
  wpm: number;
  accuracy: number;
  created_at: number;
}

export type WordSource = "common" | "letters" | "topic";
export const WORD_SOURCES: readonly WordSource[] = ["common", "letters", "topic"];

export interface HistoryEntry {
  at: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  duration: Duration;
  source: WordSource;
  topic?: string;
}

export interface PublicUser {
  nickname: string | null;
}

export const MAX_HISTORY_BATCH = 500;
