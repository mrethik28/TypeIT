import { describe, expect, it } from "vitest";
import { applyKey, computeResult, createTest, diffToKeys } from "./engine";

const type = (s: ReturnType<typeof createTest>, text: string, t = 0) =>
  [...text].reduce((acc, k) => applyKey(acc, k, t), s);

describe("engine", () => {
  it("scores a perfect minute as chars/5", () => {
    let s = createTest(["hello", "world", "again"]);
    s = type(s, "hello world ");
    const r = computeResult(s, 60_000);
    expect(r.wpm).toBe(2.4); // 12 chars / 5
    expect(r.accuracy).toBe(100);
    expect(r.correctWords).toBe(2);
  });

  it("does not count wrong words toward wpm, but does toward raw", () => {
    let s = createTest(["cat", "dog"]);
    s = type(s, "cax dog ");
    const r = computeResult(s, 60_000);
    expect(r.wpm).toBe(0.8);
    expect(r.rawWpm).toBe(1.6);
    expect(r.incorrectWords).toBe(1);
    expect(r.accuracy).toBe(75); // 6 of 8 keystrokes correct (x and its space were wrong)
  });

  it("backspace fixes the current word but keeps the error in accuracy", () => {
    let s = createTest(["cat"]);
    s = type(s, "cx");
    s = applyKey(s, "Backspace", 0);
    s = type(s, "at ");
    const r = computeResult(s, 60_000);
    expect(r.correctWords).toBe(1);
    expect(r.accuracy).toBe(80);
  });

  it("ignores leading spaces and starts the clock on first key", () => {
    let s = createTest(["a"]);
    s = applyKey(s, " ", 5);
    expect(s.startedAt).toBeNull();
    s = applyKey(s, "a", 7);
    expect(s.startedAt).toBe(7);
  });

  it("diffToKeys handles typing, deleting and replacing", () => {
    expect(diffToKeys("ca", "cat")).toEqual(["t"]);
    expect(diffToKeys("cat", "ca")).toEqual(["Backspace"]);
    expect(diffToKeys("cat", "cot")).toEqual(["Backspace", "Backspace", "o", "t"]);
    expect(diffToKeys("", "ab ")).toEqual(["a", "b", " "]);
  });
});
