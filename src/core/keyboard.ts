export type Finger =
  | "left-pinky" | "left-ring" | "left-middle" | "left-index"
  | "right-index" | "right-middle" | "right-ring" | "right-pinky"
  | "thumb";

export const ROWS: string[][] = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
];

const COLUMN_FINGERS: Finger[] = [
  "left-pinky", "left-ring", "left-middle", "left-index", "left-index",
  "right-index", "right-index", "right-middle", "right-ring", "right-pinky",
];

export const FINGER_OF: Record<string, Finger> = { " ": "thumb" };
for (const row of ROWS) row.forEach((k, col) => (FINGER_OF[k] = COLUMN_FINGERS[col]));

export const HOME_KEYS: Partial<Record<Finger, string>> = {
  "left-pinky": "a", "left-ring": "s", "left-middle": "d", "left-index": "f",
  "right-index": "j", "right-middle": "k", "right-ring": "l", "right-pinky": ";",
};

export function fingerLabel(f: Finger): string {
  return f === "thumb" ? "either thumb" : f.replace("-", " ");
}
