import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

export type Theme = "light" | "dark";
const KEY = "grannytype:theme";

const Ctx = createContext<{ theme: Theme; toggle: () => void }>({ theme: "light", toggle: () => {} });
export const useTheme = () => useContext(Ctx);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // index.html has already resolved the initial theme onto <html data-theme>.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );
  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return <Ctx.Provider value={{ theme, toggle }}>{children}</Ctx.Provider>;
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      className="theme-toggle"
      role="switch"
      aria-checked={dark}
      aria-label="Lights out (dark mode)"
      title={dark ? "Turn the lights back on" : "Turn the lights off… if you dare"}
      onClick={toggle}
    >
      <span className="lamp" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <path d="M8 2h8l3 9H5z" className="lamp-shade" />
          <path d="M12 11v8M8 21h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M14 11v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
      <span className="theme-label">{dark ? "Lights off" : "Lights on"}</span>
    </button>
  );
}
