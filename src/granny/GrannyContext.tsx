import { flushSync } from "react-dom";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "../auth/AuthContext";
import { useTheme } from "../theme";
import { Granny } from "./Granny";
import { linesFor, pick, type LineKey, type Mood } from "./lines";

interface GrannyApi {
  say: (key: LineKey, mood?: Mood) => void;
  peck: () => void;
  /** Centre stage (big, middle) vs. sidebar. */
  setStage: (centre: boolean) => void;
}

const Ctx = createContext<GrannyApi | null>(null);

export function useGranny(): GrannyApi {
  const api = useContext(Ctx);
  if (!api) throw new Error("useGranny outside GrannyProvider");
  return api;
}

const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Run a state change inside a View Transition when the browser supports it. */
export function withViewTransition(fn: () => void) {
  if (!document.startViewTransition || reduceMotion()) {
    fn();
    return;
  }
  document.startViewTransition(() => flushSync(fn));
}

export function GrannyProvider({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const darkRef = useRef(dark);
  darkRef.current = dark;

  const [line, setLine] = useState("");
  const [mood, setMood] = useState<Mood>("idle");
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);
  const [stage, setStage] = useState(false);
  const typingTimer = useRef<number | undefined>(undefined);

  const say = useCallback((key: LineKey, m: Mood = "idle") => {
    const text = pick(linesFor(key, darkRef.current));
    setLine(text);
    setMood(m);
    setShown(reduceMotion() ? text.length : 0);
  }, []);

  const peck = useCallback(() => {
    setTyping(true);
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => setTyping(false), 350);
  }, []);

  // Comment when the lights are switched (but not on load).
  const prevDark = useRef(dark);
  useEffect(() => {
    if (prevDark.current === dark) return;
    prevDark.current = dark;
    say("themeSwitch", dark ? "impressed" : "scoff");
  }, [dark, say]);

  // React to signing in or out (but not to the initial session check).
  const { user, ready } = useAuth();
  const signedIn = !!user;
  const prevSignedIn = useRef<boolean | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (prevSignedIn.current !== null && prevSignedIn.current !== signedIn) {
      say(signedIn ? "signedIn" : "signedOut", signedIn ? "impressed" : "scoff");
    }
    prevSignedIn.current = signedIn;
  }, [ready, signedIn, say]);

  // typewriter reveal of the speech bubble
  useEffect(() => {
    if (shown >= line.length) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), dark ? 40 : 24);
    return () => window.clearTimeout(id);
  }, [shown, line, dark]);

  const api = useMemo(() => ({ say, peck, setStage }), [say, peck]);
  const talking = shown < line.length;

  return (
    <Ctx.Provider value={api}>
      <div className={stage ? "layout is-stage" : "layout"}>
        <aside className="granny-panel">
          <Granny mood={mood} talking={talking} typing={typing || talking} />
          {line && (
            <div className="bubble">
              <span aria-hidden="true">{line.slice(0, shown)}</span>
              <span className="sr-only" aria-live="polite">
                {line}
              </span>
            </div>
          )}
        </aside>
        <main className="content">{children}</main>
      </div>
    </Ctx.Provider>
  );
}
