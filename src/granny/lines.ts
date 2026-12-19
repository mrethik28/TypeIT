// Everything Mildred says. She is grumpy, never cruel.

export type Mood = "idle" | "scoff" | "impressed" | "think";

export const LINES = {
  home: [
    "Oh. Another one. Sit down and don't touch the doilies.",
    "In my day we typed on cast iron and we liked it.",
    "Well? The keys won't press themselves. Unlike mine, apparently.",
    "I've been typing since before your computer was a calculator. Badly, but still.",
  ],
  testSetup: [
    "Pick your poison. Then type the words. Space moves on. Simple enough even for you.",
    "Choose a time limit. I'd choose a short one, frankly.",
  ],
  testReady: [
    "Start typing whenever you're ready. The clock starts when you do. Esc to reshuffle.",
    "Go on then. I haven't got all century.",
  ],
  topicLoading: [
    "Hold your horses, I'm asking the Gemini contraption for words.",
    "Asking the computer. It's thinking. Unlike some people.",
  ],
  topicFailed: [
    "Bah. The contraption is sulking. You'll get my words instead.",
  ],
  results: {
    slow: ["Slower than my dial-up. And I've never even had dial-up.", "Hmph. The cat walks across the keys faster than that."],
    meh: ["Adequate. Don't let it go to your head.", "Mediocre. Like the tea at the community centre."],
    good: ["...Fine. That was decent. Don't tell anyone I said so.", "Not terrible. I've seen worse. I've done worse."],
    great: ["Well I never. Who taught you that? Certainly not me.", "Show-off. ...Teach me later."],
    sloppy: ["Fast, but you spell like a pigeon. Accuracy, dear. ACCURACY."],
    best: ["A personal best? Well, don't expect a cake."],
  },
  learnIntro: [
    "Fingers on the home row: A S D F and J K L ;. Those little bumps on F and J are there for a reason, dear.",
  ],
  learnTips: [
    "Eyes on the screen, not your hands. I can see you peeking.",
    "Thumbs on the space bar. Thumbs. Not your elbow.",
    "Slow and right beats fast and wrong. I'd know, I'm neither.",
    "Each finger has its own keys. Stop letting your index finger do everything.",
  ],
  learnMistake: [
    "Wrong key. Look at the chart, not your hands!",
    "No. Try again.",
    "That's not even close. Well, it's close on the keyboard, I suppose.",
  ],
  history: ["Your track record. Try not to cry.", "Numbers don't lie. Unlike my grandson about his tax returns."],
  historyEmpty: ["No history? Then go make some."],
  leaderboard: ["The hall of people with nothing better to do.", "Strangers who type faster than you. Look upon them and despair."],
  leaderboardDown: ["The scoreboard's broken. Probably someone spilled tea on it."],
  submitted: ["There. You're on the board. Happy now?"],
} as const;

export function pick<T>(xs: readonly T[]): T {
  return xs[Math.floor(Math.random() * xs.length)];
}

export function resultLine(wpm: number, accuracy: number, personalBest: boolean): { line: string; mood: Mood } {
  if (accuracy < 85 && wpm >= 20) return { line: pick(LINES.results.sloppy), mood: "scoff" };
  if (personalBest && wpm >= 15) return { line: pick(LINES.results.best), mood: "impressed" };
  if (wpm < 20) return { line: pick(LINES.results.slow), mood: "scoff" };
  if (wpm < 40) return { line: pick(LINES.results.meh), mood: "scoff" };
  if (wpm < 65) return { line: pick(LINES.results.good), mood: "impressed" };
  return { line: pick(LINES.results.great), mood: "impressed" };
}
