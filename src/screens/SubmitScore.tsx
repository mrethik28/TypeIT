import { useState } from "react";
import { submitScore } from "../api";
import { useAuth } from "../auth/AuthContext";
import { GoogleButton } from "../auth/GoogleButton";
import type { Duration } from "../core/shared";
import { useGranny } from "../granny/GrannyContext";

export function SubmitScore(props: { wpm: number; accuracy: number; duration: Duration }) {
  const { ready, clientId, user, openNickname } = useAuth();
  const { say } = useGranny();
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | { error: string }>("idle");

  if (!ready) return null;
  if (!clientId) return <p className="muted small">The leaderboard needs sign-in, which isn't set up on this server yet.</p>;

  if (!user) {
    return (
      <div className="submit-score">
        <p className="muted">Sign in to put this score on the leaderboard and keep your history on every device.</p>
        <GoogleButton />
      </div>
    );
  }

  if (status === "sent") return <p className="submit-score muted">Posted. <a href="#/leaderboard">See the leaderboard</a></p>;

  const post = async () => {
    setStatus("sending");
    try {
      await submitScore(props);
      setStatus("sent");
      say("submitted", "scoff");
    } catch (e) {
      setStatus({ error: (e as Error).message });
    }
  };

  return (
    <div className="submit-score">
      {user.nickname ? (
        <button className="secondary" onClick={post} disabled={status === "sending"}>
          Post to leaderboard as {user.nickname}
        </button>
      ) : (
        <button className="secondary" onClick={() => openNickname(true)}>Choose a leaderboard name</button>
      )}
      {typeof status === "object" && <p className="error" role="alert">{status.error}</p>}
    </div>
  );
}
