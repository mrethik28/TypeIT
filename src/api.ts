import type { Duration, LeaderboardEntry } from "./core/shared";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body;
}

export async function fetchTopicWords(topic: string): Promise<string[]> {
  const { words } = await request<{ words: string[] }>(`/api/words?topic=${encodeURIComponent(topic)}`);
  return words;
}

export async function fetchLeaderboard(duration: Duration): Promise<LeaderboardEntry[]> {
  const { entries } = await request<{ entries: LeaderboardEntry[] }>(`/api/leaderboard?duration=${duration}`);
  return entries;
}

export async function submitScore(s: { nickname: string; wpm: number; accuracy: number; duration: Duration }) {
  await request("/api/scores", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(s),
  });
}
