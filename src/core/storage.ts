import type { Duration } from "./shared";

export type WordSource = "common" | "letters" | "topic";

export interface HistoryEntry {
  at: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  duration: Duration;
  source: WordSource;
  topic?: string;
}

export interface Settings {
  source: WordSource;
  avgLen: number;
  duration: Duration;
  topic: string;
}

const KEYS = { history: "grannytype:history:v1", settings: "grannytype:settings:v1", nickname: "grannytype:nickname" };
const MAX_HISTORY = 500;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or disabled: the app still works, it just forgets */
  }
}

export const loadHistory = () => read<HistoryEntry[]>(KEYS.history, []);
export function addHistory(entry: HistoryEntry) {
  write(KEYS.history, [...loadHistory(), entry].slice(-MAX_HISTORY));
}
export const clearHistory = () => write(KEYS.history, []);

export const DEFAULT_SETTINGS: Settings = { source: "common", avgLen: 5, duration: 60, topic: "" };
export const loadSettings = () => ({ ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(KEYS.settings, {}) });
export const saveSettings = (s: Settings) => write(KEYS.settings, s);

export const loadNickname = () => read<string>(KEYS.nickname, "");
export const saveNickname = (n: string) => write(KEYS.nickname, n);

export function bestWpm(history: HistoryEntry[], duration: Duration, source: WordSource): number {
  return history
    .filter((h) => h.duration === duration && h.source === source)
    .reduce((m, h) => Math.max(m, h.wpm), 0);
}
