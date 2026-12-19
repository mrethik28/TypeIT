import { useEffect, useState } from "react";
import { fetchLeaderboard } from "../api";
import type { Duration, LeaderboardEntry } from "../core/shared";
import { useGranny } from "../granny/GrannyContext";
import { useAuth } from "../auth/AuthContext";
import { DurationTabs } from "./DurationTabs";

export function LeaderboardScreen() {
  const { say } = useGranny();
  const { user } = useAuth();
  const [duration, setDuration] = useState<Duration>(60);
  const [state, setState] = useState<{ entries?: LeaderboardEntry[]; error?: string }>({});

  useEffect(() => say("leaderboard"), [say]);
  useEffect(() => {
    let alive = true;
    setState({});
    fetchLeaderboard(duration)
      .then((entries) => alive && setState({ entries }))
      .catch((e: Error) => {
        if (!alive) return;
        setState({ error: e.message });
        say("leaderboardDown", "scoff");
      });
    return () => {
      alive = false;
    };
  }, [duration, say]);

  return (
    <section>
      <h1>Leaderboard</h1>
      <p className="lede">Best score per person, everyday-words tests only.{user ? "" : " Sign in to post yours."}</p>
      <DurationTabs value={duration} onChange={setDuration} />
      {state.error && <p className="error" role="alert">Couldn't load the leaderboard: {state.error}</p>}
      {!state.entries && !state.error && <p className="muted">Loading…</p>}
      {state.entries?.length === 0 && <p className="muted">Nobody yet. <a href="#/test">Be the first.</a></p>}
      {!!state.entries?.length && (
        <table className="table">
          <caption className="sr-only">Top scores for {duration}-second tests</caption>
          <thead>
            <tr><th className="num">#</th><th>Nickname</th><th className="num">WPM</th><th className="num">Accuracy</th><th>Date</th></tr>
          </thead>
          <tbody>
            {state.entries.map((e, i) => (
              <tr key={e.nickname}>
                <td className="num">{i + 1}</td><td>{e.nickname}</td>
                <td className="num">{e.wpm}</td><td className="num">{e.accuracy}%</td>
                <td>{new Date(e.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
