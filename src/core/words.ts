export type Rng = () => number;

/** Average-length window, as in the original app: avg ± avg/2. */
export function lengthWindow(avgLen: number): [number, number] {
  const spread = Math.floor(avgLen / 2);
  return [Math.max(2, avgLen - spread), avgLen + spread];
}

export function pickWords(pool: string[], count: number, avgLen: number, rng: Rng = Math.random): string[] {
  const [min, max] = lengthWindow(avgLen);
  let candidates = pool.filter((w) => w.length >= min && w.length <= max);
  if (candidates.length < 10) candidates = pool; // tiny topic lists: don't starve
  if (candidates.length === 0) return [];
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    let w = candidates[Math.floor(rng() * candidates.length)];
    // avoid immediate repeats when we can
    if (candidates.length > 1 && w === out[out.length - 1]) {
      w = candidates[(candidates.indexOf(w) + 1) % candidates.length];
    }
    out.push(w);
  }
  return out;
}

export function randomLetterWords(count: number, avgLen: number, rng: Rng = Math.random): string[] {
  const [min, max] = lengthWindow(avgLen);
  const letters = "abcdefghijklmnopqrstuvwxyz";
  return Array.from({ length: count }, () => {
    const len = min + Math.floor(rng() * (max - min + 1));
    return Array.from({ length: len }, () => letters[Math.floor(rng() * 26)]).join("");
  });
}
