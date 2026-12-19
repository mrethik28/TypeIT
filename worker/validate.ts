import { isDuration, MAX_WPM, NICKNAME_PATTERN, type Duration } from "../src/core/shared";

export interface ScoreSubmission {
  nickname: string;
  wpm: number;
  accuracy: number;
  duration: Duration;
}

const BLOCKED = ["fuck", "shit", "cunt", "nigg", "fag", "bitch", "whore", "slut", "rape", "nazi"];

export function isClean(text: string): boolean {
  const t = text.toLowerCase().replace(/[^a-z]/g, "");
  return !BLOCKED.some((b) => t.includes(b));
}

export function parseScore(body: unknown): ScoreSubmission | string {
  if (typeof body !== "object" || body === null) return "Expected a JSON object.";
  const { nickname, wpm, accuracy, duration } = body as Record<string, unknown>;
  if (typeof nickname !== "string" || !NICKNAME_PATTERN.test(nickname.trim()))
    return "Nickname must be 2–20 letters, numbers, spaces, _ or -.";
  if (!isClean(nickname)) return "Pick a politer nickname.";
  if (typeof wpm !== "number" || !Number.isFinite(wpm) || wpm <= 0 || wpm > MAX_WPM) return "Invalid wpm.";
  if (typeof accuracy !== "number" || !Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100)
    return "Invalid accuracy.";
  if (!isDuration(duration)) return "Invalid duration.";
  return { nickname: nickname.trim(), wpm: Math.round(wpm * 10) / 10, accuracy: Math.round(accuracy * 10) / 10, duration };
}
