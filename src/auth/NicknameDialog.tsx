import { useEffect, useRef, useState } from "react";
import { NICKNAME_PATTERN } from "../core/shared";
import { useAuth } from "./AuthContext";

export function NicknameDialog() {
  const { user, nicknameOpen, openNickname, setNickname } = useAuth();
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (nicknameOpen && user && !d.open) {
      setName(user.nickname ?? "");
      setError(null);
      d.showModal();
    } else if ((!nicknameOpen || !user) && d.open) d.close();
  }, [nicknameOpen, user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!NICKNAME_PATTERN.test(n)) return setError("2–20 letters, numbers, spaces, _ or -.");
    setBusy(true);
    try {
      await setNickname(n);
      openNickname(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog ref={ref} className="nickname-dialog" aria-labelledby="nick-title" onClose={() => openNickname(false)}>
      <form onSubmit={save}>
        <h2 id="nick-title">What shall we call you?</h2>
        <p className="muted">This is the only thing other people see on the leaderboard. Your email isn't stored.</p>
        <label>
          <span className="tape">Leaderboard name</span>
          <input className="paper-input" value={name} maxLength={20} autoFocus onChange={(e) => setName(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="primary" disabled={busy}>Save</button>
          <button type="button" className="link" onClick={() => openNickname(false)}>Later</button>
        </div>
      </form>
    </dialog>
  );
}
