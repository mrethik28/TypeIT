import { useState } from "react";
import { submitScore } from "../api";
import { NICKNAME_PATTERN, type Duration } from "../core/shared";
import { loadNickname, saveNickname } from "../core/storage";
import { useGranny } from "../granny/GrannyContext";

export function SubmitScore(props: { wpm: number; accuracy: number; duration: Duration }) {
  const { say } = useGranny();
  const [nickname, setNickname] = useState(loadNickname);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | string>("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = nickname.trim();
    if (!NICKNAME_PATTERN.test(name)) {
      setStatus("Nickname: 2–20 letters, numbers, spaces, _ or -.");
      return;
    }
    setStatus("sending");
    try {
      await submitScore({ nickname: name, ...props });
      saveNickname(name);
      setStatus("sent");
      say("submitted", "scoff");
    } catch (err) {
      setStatus((err as Error).message);
    }
  };

  if (status === "sent") return <p className="muted">Submitted. <a href="#/leaderboard">View leaderboard</a></p>;
  return (
    <form className="submit-score" onSubmit={submit}>
      <label>
        <span className="tape">Nickname</span>
        <input className="paper-input" value={nickname} maxLength={20} onChange={(e) => setNickname(e.target.value)} />
      </label>
      <button disabled={status === "sending"}>Submit to leaderboard</button>
      {status !== "idle" && status !== "sending" && <p className="error" role="alert">{status}</p>}
    </form>
  );
}
