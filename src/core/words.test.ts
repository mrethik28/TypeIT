import { describe, expect, it } from "vitest";
import { lengthWindow, pickWords, randomLetterWords } from "./words";
import { normalizeTopic, sanitizeWords } from "./shared";

let seed = 1;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("words", () => {
  it("length window matches the original app's spread", () => {
    expect(lengthWindow(4)).toEqual([2, 6]);
    expect(lengthWindow(7)).toEqual([4, 10]);
  });

  it("pickWords respects the length window", () => {
    const pool = ["a", "to", "cat", "lamp", "house", "dragons", "elephants", "extraordinary"];
    const big = [...pool, ...pool.map((w) => w + "s"), ...pool.map((w) => w + "y")];
    const words = pickWords(big, 50, 4, rng);
    expect(words).toHaveLength(50);
    for (const w of words) expect(w.length >= 2 && w.length <= 6).toBe(true);
  });

  it("pickWords falls back to the whole pool when too few words fit", () => {
    const words = pickWords(["a", "extraordinary"], 5, 4, rng);
    expect(words).toHaveLength(5);
  });

  it("randomLetterWords are lowercase within the window", () => {
    for (const w of randomLetterWords(30, 6, rng)) expect(w).toMatch(/^[a-z]{3,9}$/);
  });

  it("sanitizeWords drops junk", () => {
    expect(sanitizeWords(["Hello", "hello", "rock'n", "ok", 3, "x", "supercalifragilistic"]))
      .toEqual(["hello", "ok"]);
    expect(sanitizeWords("nope")).toEqual([]);
  });

  it("normalizeTopic collapses whitespace", () => {
    expect(normalizeTopic("  Outer   Space ")).toBe("outer space");
  });
});
