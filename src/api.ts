import type { Duration, HistoryEntry, LeaderboardEntry, PublicUser } from "./core/shared";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit & { body?: string }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "same-origin",
    headers: init?.body ? { "content-type": "application/json", ...init.headers } : init?.headers,
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status);
  return body;
}
const send = (method: string, body?: unknown) => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

export async function fetchTopicWords(topic: string): Promise<string[]> {
  return (await request<{ words: string[] }>(`/api/words?topic=${encodeURIComponent(topic)}`)).words;
}

export async function fetchLeaderboard(duration: Duration): Promise<LeaderboardEntry[]> {
  return (await request<{ entries: LeaderboardEntry[] }>(`/api/leaderboard?duration=${duration}`)).entries;
}

export async function submitScore(s: { wpm: number; accuracy: number; duration: Duration }) {
  await request("/api/scores", send("POST", s));
}

export const fetchMe = () => request<{ user: PublicUser | null; googleClientId: string | null }>("/api/me");
export const loginWithGoogle = async (credential: string) =>
  (await request<{ user: PublicUser }>("/api/auth/google", send("POST", { credential }))).user;
export const logout = () => request("/api/auth/logout", send("POST", {}));
export const updateNickname = async (nickname: string) =>
  (await request<{ user: PublicUser }>("/api/me", send("PUT", { nickname }))).user;
export const deleteAccount = () => request("/api/me", send("DELETE", {}));

export const fetchServerHistory = async () => (await request<{ entries: HistoryEntry[] }>("/api/history")).entries;
export const uploadHistory = (entries: HistoryEntry[]) => request("/api/history", send("POST", { entries }));
export const clearServerHistory = () => request("/api/history", send("DELETE", {}));
