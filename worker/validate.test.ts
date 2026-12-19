import { describe, expect, it } from "vitest";
import { isClean, parseHistory, parseNickname, parseScore } from "./validate";

describe("parseScore", () => {
  const ok = { wpm: 72.34, accuracy: 96.12, duration: 60 };
  it("accepts and rounds a valid score", () => {
    expect(parseScore(ok)).toEqual({ wpm: 72.3, accuracy: 96.1, duration: 60 });
  });
  it.each([[{ ...ok, wpm: 9999 }], [{ ...ok, wpm: "70" }], [{ ...ok, accuracy: 101 }], [{ ...ok, duration: 45 }], [null]])(
    "rejects %j",
    (bad) => expect(typeof parseScore(bad)).toBe("string"),
  );
});

describe("parseNickname", () => {
  it("trims and collapses spaces", () => expect(parseNickname("  Speedy   Gran ")).toBe("Speedy Gran"));
  it.each(["x", "<script>", "a".repeat(21), 42, "Sh it"])("rejects %j", (bad) => {
    expect(typeof parseNickname(bad)).toBe("object");
  });
  it("filters rude names", () => {
    expect(isClean("Sh it")).toBe(false);
    expect(isClean("Grandma")).toBe(true);
  });
});

describe("parseHistory", () => {
  const now = Date.UTC(2026, 11, 19);
  const good = { at: now - 1000, wpm: 50.04, rawWpm: 55, accuracy: 97, duration: 60, source: "common" };
  it("keeps valid entries and drops invalid ones", () => {
    const res = parseHistory(
      { entries: [good, { ...good, at: 5 }, { ...good, source: "evil" }, { ...good, source: "topic", topic: "space" }, "junk"] },
      now,
    );
    expect(res).toEqual([{ ...good, wpm: 50 }, { ...good, wpm: 50, source: "topic", topic: "space" }]);
  });
  it("rejects oversized batches and wrong shapes", () => {
    expect(typeof parseHistory({ entries: Array(501).fill(good) }, now)).toBe("string");
    expect(typeof parseHistory([good], now)).toBe("string");
  });
});
