import { describe, expect, it } from "vitest";
import { isClean, parseScore } from "./validate";

describe("parseScore", () => {
  const ok = { nickname: "Speedy", wpm: 72.34, accuracy: 96.12, duration: 60 };
  it("accepts and rounds a valid score", () => {
    expect(parseScore(ok)).toEqual({ nickname: "Speedy", wpm: 72.3, accuracy: 96.1, duration: 60 });
  });
  it.each([
    [{ ...ok, nickname: "x" }],
    [{ ...ok, nickname: "<script>" }],
    [{ ...ok, wpm: 9999 }],
    [{ ...ok, wpm: "70" }],
    [{ ...ok, accuracy: 101 }],
    [{ ...ok, duration: 45 }],
    [null],
  ])("rejects %j", (bad) => {
    expect(typeof parseScore(bad)).toBe("string");
  });
  it("filters rude names", () => {
    expect(isClean("Sh it")).toBe(false);
    expect(isClean("Mildred")).toBe(true);
  });
});
