// Pure typing-test engine. No DOM, no timers: the UI feeds it keys and timestamps.

export interface TestState {
  words: string[];
  /** What the user typed for each word they have committed (pressed space on). */
  committed: string[];
  /** Text typed so far for the current word. */
  current: string;
  keystrokes: number;
  correctKeystrokes: number;
  startedAt: number | null;
}

export interface TestResult {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctWords: number;
  incorrectWords: number;
  elapsedSec: number;
}

export function createTest(words: string[]): TestState {
  return { words, committed: [], current: "", keystrokes: 0, correctKeystrokes: 0, startedAt: null };
}

export function currentWord(s: TestState): string {
  return s.words[s.committed.length] ?? "";
}

export function appendWords(s: TestState, more: string[]): TestState {
  return { ...s, words: [...s.words, ...more] };
}

export function wordsRemaining(s: TestState): number {
  return s.words.length - s.committed.length;
}

/** key is a single printable character, " " or "Backspace". */
export function applyKey(s: TestState, key: string, now: number): TestState {
  if (key === "Backspace") {
    return s.current ? { ...s, current: s.current.slice(0, -1) } : s;
  }
  if (key.length !== 1) return s;
  const startedAt = s.startedAt ?? now;

  if (key === " ") {
    if (!s.current) return s; // ignore leading / double spaces
    const target = currentWord(s);
    return {
      ...s,
      startedAt,
      committed: [...s.committed, s.current],
      current: "",
      keystrokes: s.keystrokes + 1,
      correctKeystrokes: s.correctKeystrokes + (s.current === target ? 1 : 0),
    };
  }

  const target = currentWord(s);
  const ok = target[s.current.length] === key;
  return {
    ...s,
    startedAt,
    current: s.current + key,
    keystrokes: s.keystrokes + 1,
    correctKeystrokes: s.correctKeystrokes + (ok ? 1 : 0),
  };
}

/**
 * Translate a change in a text input's value into keys. Works for physical
 * keyboards, mobile IMEs and paste, which don't all fire usable keydown events.
 */
export function diffToKeys(prev: string, next: string): string[] {
  let common = 0;
  while (common < prev.length && common < next.length && prev[common] === next[common]) common++;
  const keys: string[] = [];
  for (let i = common; i < prev.length; i++) keys.push("Backspace");
  for (const ch of next.slice(common)) keys.push(ch);
  return keys;
}

/** Standard WPM: one "word" = 5 characters. Only correctly typed words (plus their space) count. */
export function computeResult(s: TestState, elapsedMs: number): TestResult {
  const minutes = Math.max(elapsedMs, 1) / 60000;
  let correctChars = 0;
  let typedChars = 0;
  let correctWords = 0;
  s.committed.forEach((typed, i) => {
    typedChars += typed.length + 1;
    if (typed === s.words[i]) {
      correctWords++;
      correctChars += typed.length + 1;
    }
  });
  // Credit a partially typed final word if it's correct so far.
  typedChars += s.current.length;
  if (s.current && currentWord(s).startsWith(s.current)) correctChars += s.current.length;

  const round1 = (n: number) => Math.round(n * 10) / 10;
  return {
    wpm: round1(correctChars / 5 / minutes),
    rawWpm: round1(typedChars / 5 / minutes),
    accuracy: s.keystrokes ? round1((s.correctKeystrokes / s.keystrokes) * 100) : 0,
    correctWords,
    incorrectWords: s.committed.length - correctWords,
    elapsedSec: Math.round(elapsedMs / 1000),
  };
}
