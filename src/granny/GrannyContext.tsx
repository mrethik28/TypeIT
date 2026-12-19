import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Granny } from "./Granny";
import { pick, type Mood } from "./lines";

interface GrannyApi {
  say: (line: string | readonly string[], mood?: Mood) => void;
  peck: () => void;
}

const Ctx = createContext<GrannyApi | null>(null);

export function useGranny(): GrannyApi {
  const api = useContext(Ctx);
  if (!api) throw new Error("useGranny outside GrannyProvider");
  return api;
}

const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export function GrannyProvider({ children }: { children: ReactNode }) {
  const [line, setLine] = useState("");
  const [mood, setMood] = useState<Mood>("idle");
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef<number | undefined>(undefined);

  const say = useCallback((l: string | readonly string[], m: Mood = "idle") => {
    const text = typeof l === "string" ? l : pick(l);
    setLine(text);
    setMood(m);
    setShown(reduceMotion() ? text.length : 0);
  }, []);

  const peck = useCallback(() => {
    setTyping(true);
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => setTyping(false), 350);
  }, []);

  // typewriter reveal of the speech bubble
  useEffect(() => {
    if (shown >= line.length) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), 24);
    return () => window.clearTimeout(id);
  }, [shown, line]);

  const api = useMemo(() => ({ say, peck }), [say, peck]);
  const talking = shown < line.length;

  return (
    <Ctx.Provider value={api}>
      <div className="layout">
        <aside className="granny-panel">
          <Granny mood={mood} talking={talking} typing={typing || talking} />
          {line && (
            <div className="bubble">
              <span aria-hidden="true">{line.slice(0, shown)}</span>
              <span className="sr-only" aria-live="polite">
                {line}
              </span>
              <span className="bubble-name">— Mildred</span>
            </div>
          )}
        </aside>
        <main className="content">{children}</main>
      </div>
    </Ctx.Provider>
  );
}
