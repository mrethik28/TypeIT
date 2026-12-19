import { useEffect, useState } from "react";
import { GrannyProvider } from "./granny/GrannyContext";
import { ThemeProvider, ThemeToggle } from "./theme";
import { AuthProvider } from "./auth/AuthContext";
import { AccountMenu } from "./auth/AccountMenu";
import { NicknameDialog } from "./auth/NicknameDialog";
import { TestScreen } from "./screens/TestScreen";
import { LearnScreen } from "./screens/LearnScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { LeaderboardScreen } from "./screens/LeaderboardScreen";

const ROUTES = {
  "": { label: "Speed test", Screen: TestScreen },
  learn: { label: "Learn to type", Screen: LearnScreen },
  history: { label: "Your progress", Screen: HistoryScreen },
  leaderboard: { label: "Leaderboard", Screen: LeaderboardScreen },
} as const;
export type Route = keyof typeof ROUTES;

const current = (): Route => {
  const r = location.hash.replace(/^#\/?/, "");
  return (r in ROUTES ? r : "") as Route;
};

export function App() {
  const [route, setRoute] = useState<Route>(current);
  // Bumped when the logo is clicked on the test page, to start a fresh test.
  const [fresh, setFresh] = useState(0);
  useEffect(() => {
    const onHash = () => setRoute(current());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    document.title = route ? `${ROUTES[route].label} · GrannyType` : "GrannyType";
  }, [route]);

  const here = (r: Route) => (route === r ? "page" : undefined);
  const { Screen } = ROUTES[route];
  return (
    <ThemeProvider>
      <AuthProvider>
        <header className="topbar">
          <a
            href="#/"
            className="logo"
            aria-label="GrannyType: speed test"
            aria-current={here("")}
            onClick={() => route === "" && setFresh((n) => n + 1)}
          >
            Granny<span>Type</span>
          </a>
          <nav aria-label="Main">
            <a href="#/learn" aria-current={here("learn")}>Learn</a>
          </nav>
          <div className="topbar-end">
            <a href="#/history" className="icon-btn" aria-label="Your progress" title="Your progress" aria-current={here("history")}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3v18h18" />
                <path d="M7 15l4-5 3 3 5-7" />
              </svg>
            </a>
            <a href="#/leaderboard" className="icon-btn" aria-label="Leaderboard" title="Leaderboard" aria-current={here("leaderboard")}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
                <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
              </svg>
            </a>
            <ThemeToggle />
            <AccountMenu />
          </div>
        </header>
        <GrannyProvider>
          <Screen key={`${route}:${fresh}`} />
        </GrannyProvider>
        <NicknameDialog />
      </AuthProvider>
    </ThemeProvider>
  );
}
