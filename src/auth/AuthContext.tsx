import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as api from "../api";
import { MAX_HISTORY_BATCH, type HistoryEntry, type PublicUser } from "../core/shared";
import { loadHistory } from "../core/storage";
import { forgetGoogleAutoSelect } from "./google";

interface Auth {
  /** false until /api/me has answered */
  ready: boolean;
  /** null when sign-in isn't configured on the server */
  clientId: string | null;
  user: PublicUser | null;
  signIn: (credential: string) => Promise<void>;
  signOut: () => Promise<void>;
  setNickname: (name: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  /** Save a finished test to the account, if signed in. Never throws. */
  recordResult: (entry: HistoryEntry) => void;
  nicknameOpen: boolean;
  openNickname: (open: boolean) => void;
}

const Ctx = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const a = useContext(Ctx);
  if (!a) throw new Error("useAuth outside AuthProvider");
  return a;
}

async function importLocalHistory() {
  const local = loadHistory();
  for (let i = 0; i < local.length; i += MAX_HISTORY_BATCH) {
    await api.uploadHistory(local.slice(i, i + MAX_HISTORY_BATCH));
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [clientId, setClientId] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [nicknameOpen, openNickname] = useState(false);

  useEffect(() => {
    api
      .fetchMe()
      .then((me) => {
        setUser(me.user);
        setClientId(me.googleClientId);
      })
      .catch(() => {
        /* offline or API down: play on as a guest */
      })
      .finally(() => setReady(true));
  }, []);

  const signIn = useCallback(async (credential: string) => {
    const u = await api.loginWithGoogle(credential);
    setUser(u);
    // Bring this browser's history along; duplicates are ignored server-side.
    importLocalHistory().catch((e) => console.warn("history import failed", e));
    if (!u.nickname) openNickname(true);
  }, []);

  const signOut = useCallback(async () => {
    await api.logout().catch(() => {});
    forgetGoogleAutoSelect();
    setUser(null);
  }, []);

  const setNickname = useCallback(async (name: string) => {
    setUser(await api.updateNickname(name));
  }, []);

  const deleteAccount = useCallback(async () => {
    await api.deleteAccount();
    forgetGoogleAutoSelect();
    setUser(null);
  }, []);

  const recordResult = useCallback(
    (entry: HistoryEntry) => {
      if (user) api.uploadHistory([entry]).catch((e) => console.warn("couldn't sync result", e));
    },
    [user],
  );

  const value = useMemo(
    () => ({ ready, clientId, user, signIn, signOut, setNickname, deleteAccount, recordResult, nicknameOpen, openNickname }),
    [ready, clientId, user, signIn, signOut, setNickname, deleteAccount, recordResult, nicknameOpen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
