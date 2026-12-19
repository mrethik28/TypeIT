import {
  isDuration, MAX_HISTORY_BATCH, MAX_WPM, NICKNAME_PATTERN, WORD_SOURCES,
  type Duration, type HistoryEntry, type WordSource,
} from "../src/core/shared";

const BLOCKED = ["fuck", "shit", "cunt", "nigg", "fag", "bitch", "whore", "slut", "rape", "nazi"];

export function isClean(text: string): boolean {
  const t = text.toLowerCase().replace(/[^a-z]/g, "");
  return !BLOCKED.some((b) => t.includes(b));
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const num = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

export function parseNickname(v: unknown): string | { error: string } {
  if (typeof v !== "string") return { error: "Nickname required." };
  const name = v.trim().replace(/\s+/g, " ");
  if (!NICKNAME_PATTERN.test(name)) return { error: "Nickname must be 2–20 letters, numbers, spaces, _ or -." };
  if (!isClean(name)) return { error: "Pick a politer nickname." };
  return name;
}

export interface ScoreSubmission {
  wpm: number;
  accuracy: number;
  duration: Duration;
}

export function parseScore(body: unknown): ScoreSubmission | string {
  if (typeof body !== "object" || body === null) return "Expected a JSON object.";
  const { wpm, accuracy, duration } = body as Record<string, unknown>;
  if (!num(wpm, 0.1, MAX_WPM)) return "Invalid wpm.";
  if (!num(accuracy, 0, 100)) return "Invalid accuracy.";
  if (!isDuration(duration)) return "Invalid duration.";
  return { wpm: round1(wpm), accuracy: round1(accuracy), duration };
}

const EARLIEST = Date.UTC(2024, 0, 1);

/** Validate an uploaded batch of history entries; invalid ones are dropped, not fatal. */
export function parseHistory(body: unknown, now = Date.now()): HistoryEntry[] | string {
  const entries = (body as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(entries)) return "Expected { entries: [...] }.";
  if (entries.length > MAX_HISTORY_BATCH) return `At most ${MAX_HISTORY_BATCH} entries per request.`;
  const out: HistoryEntry[] = [];
  for (const e of entries) {
    if (typeof e !== "object" || e === null) continue;
    const { at, wpm, rawWpm, accuracy, duration, source, topic } = e as Record<string, unknown>;
    if (!num(at, EARLIEST, now + 86_400_000) || !Number.isInteger(at)) continue;
    if (!num(wpm, 0, MAX_WPM) || !num(rawWpm, 0, MAX_WPM * 2) || !num(accuracy, 0, 100)) continue;
    if (!isDuration(duration) || !WORD_SOURCES.includes(source as WordSource)) continue;
    const t = typeof topic === "string" ? topic.slice(0, 40) : undefined;
    out.push({
      at, wpm: round1(wpm), rawWpm: round1(rawWpm), accuracy: round1(accuracy), duration,
      source: source as WordSource, ...(source === "topic" && t ? { topic: t } : {}),
    });
  }
  return out;
}
