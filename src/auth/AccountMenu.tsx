import { useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { GoogleButton } from "./GoogleButton";

export function AccountMenu() {
  const { ready, clientId, user, signOut, deleteAccount, openNickname } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (!ready || !clientId) return null;
  if (!user) return <GoogleButton icon />;

  return (
    <div className="account" ref={ref}>
      <button
        className="account-chip"
        aria-label={`Account: ${user.nickname ?? "no leaderboard name yet"}`}
        title={user.nickname ?? "Account"}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="avatar" aria-hidden="true">{(user.nickname ?? "?").slice(0, 1).toUpperCase()}</span>
      </button>
      {open && (
        <div className="account-menu" role="menu">
          <button role="menuitem" onClick={() => { setOpen(false); openNickname(true); }}>
            {user.nickname ? "Change leaderboard name" : "Choose leaderboard name"}
          </button>
          <button role="menuitem" onClick={() => { setOpen(false); void signOut(); }}>Sign out</button>
          <button
            role="menuitem"
            className="danger"
            onClick={() => {
              setOpen(false);
              if (confirm("Delete your account? Your synced history and leaderboard scores will be erased. This can't be undone.")) {
                deleteAccount().catch((e: Error) => alert(e.message));
              }
            }}
          >
            Delete account
          </button>
        </div>
      )}
    </div>
  );
}
