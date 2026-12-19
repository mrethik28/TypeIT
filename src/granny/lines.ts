// Everything Granny says. Lights on: grumpy. Lights off: something worse.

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
  topicInvalid: ["A topic, dear. Two to forty letters. It's not complicated."],
  topicLoading: [
    "Hold your horses, I'm asking the Gemini contraption for words.",
    "Asking the computer. It's thinking. Unlike some people.",
  ],
  topicFailed: ["Bah. The contraption is sulking. You'll get my words instead."],
  resultSlow: ["Slower than my dial-up. And I've never even had dial-up.", "Hmph. The cat walks across the keys faster than that."],
  resultMeh: ["Adequate. Don't let it go to your head.", "Mediocre. Like the tea at the community centre."],
  resultGood: ["...Fine. That was decent. Don't tell anyone I said so.", "Not terrible. I've seen worse. I've done worse."],
  resultGreat: ["Well I never. Who taught you that? Certainly not me.", "Show-off. ...Teach me later."],
  resultSloppy: ["Fast, but you spell like a pigeon. Accuracy, dear. ACCURACY."],
  resultBest: ["A personal best? Well, don't expect a cake."],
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
  themeSwitch: ["Ugh. Who opened the curtains? My eyes."],
  signedIn: ["Signed in, are we? Fancy. I'll remember your scores now. Every last one."],
  signedOut: ["Off you go then. Don't let the door hit you."],
  needsSignIn: ["The leaderboard is for people who sign in, dear. I don't let strangers on my list."],
} as const satisfies Record<string, readonly string[]>;

export type LineKey = keyof typeof LINES;

/** Lights-off variants. Anything missing falls back to the normal line. */
export const DARK_LINES: Partial<Record<LineKey, readonly string[]>> = {
  home: [
    "Oh, you came back. They always come back.",
    "Sit. The chair is still warm from the last one.",
    "I've been typing for a very... long... time. Would you like to see what I'm writing?",
  ],
  testSetup: ["Choose how long you'll last. Choose carefully."],
  testReady: ["Type. Don't stop typing. I'm right behind the screen.", "The clock starts when you do. It always does."],
  topicInvalid: ["Speak clearly, child. Two to forty letters. I can't read your mind. Yet."],
  topicLoading: ["I'm summoning words from the machine. It doesn't want to give them."],
  topicFailed: ["The machine refused. My words will have to do. They've done before."],
  resultSlow: ["So slow. I could have knitted you a shroud in that time.", "Your fingers are cold. How very... promising."],
  resultMeh: ["Average. The last one was average too. Nobody remembers them now."],
  resultGood: ["Quick fingers. I'd like to keep those.", "Good. Good. Do it again. And again. Forever."],
  resultGreat: ["Faster than me? Nobody is faster than me. Not for long."],
  resultSloppy: ["Every mistake you make... I write it down. In my little book."],
  resultBest: ["A personal best. I'll add it to your file. I keep a file."],
  learnIntro: ["Home row, dear. Fingers on the bumps. Feel them? Good. Now don't move."],
  learnTips: ["Don't look down at your hands. Don't look behind you either.", "Steady fingers. Steady. Shhh."],
  learnMistake: ["Wrong.", "Wrong again. I'm counting.", "Tsk. The keys remember, you know."],
  history: ["Every test you've ever taken. I've been watching all of them."],
  historyEmpty: ["Nothing yet. We have time. So much time."],
  leaderboard: ["Their names, carved in the wood. Some of them still visit."],
  leaderboardDown: ["The board has gone quiet. They do that sometimes."],
  submitted: ["Your name is on the list now. You can't take it off."],
  themeSwitch: ["Ahh. Much better. Now I can see you properly."],
  signedIn: ["Now I know who you are. I'll be keeping your records. Forever."],
  signedOut: ["You can leave. You'll be back. They always come back."],
  needsSignIn: ["Tell me who you are first. I only carve names I know."],
};

export function pick<T>(xs: readonly T[]): T {
  return xs[Math.floor(Math.random() * xs.length)];
}

export function linesFor(key: LineKey, dark: boolean): readonly string[] {
  return (dark && DARK_LINES[key]) || LINES[key];
}

export function resultLine(wpm: number, accuracy: number, personalBest: boolean): { key: LineKey; mood: Mood } {
  if (accuracy < 85 && wpm >= 20) return { key: "resultSloppy", mood: "scoff" };
  if (personalBest && wpm >= 15) return { key: "resultBest", mood: "impressed" };
  if (wpm < 20) return { key: "resultSlow", mood: "scoff" };
  if (wpm < 40) return { key: "resultMeh", mood: "scoff" };
  if (wpm < 65) return { key: "resultGood", mood: "impressed" };
  return { key: "resultGreat", mood: "impressed" };
}
