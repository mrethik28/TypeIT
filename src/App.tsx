import { useEffect, useState } from "react";
import { GrannyProvider } from "./granny/GrannyContext";
import { ThemeProvider, ThemeToggle } from "./theme";
import { AuthProvider } from "./auth/AuthContext";
import { AccountMenu } from "./auth/AccountMenu";
import { NicknameDialog } from "./auth/NicknameDialog";
import { HomeScreen } from "./screens/HomeScreen";
import { TestScreen } from "./screens/TestScreen";
import { LearnScreen } from "./screens/LearnScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { LeaderboardScreen } from "./screens/LeaderboardScreen";

const ROUTES = {
  "": { label: "Home", Screen: HomeScreen },
  test: { label: "Speed test", Screen: TestScreen },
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
  useEffect(() => {
    const onHash = () => setRoute(current());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    document.title = route ? `${ROUTES[route].label} · GrannyType` : "GrannyType";
  }, [route]);

  const { Screen } = ROUTES[route];
  return (
    <ThemeProvider>
      <AuthProvider>
        <header className="topbar">
          <a href="#/" className="logo">
            Granny<span>Type</span>
          </a>
          <nav aria-label="Main">
            {(Object.keys(ROUTES) as Route[])
              .filter((r) => r)
              .map((r) => (
                <a key={r} href={`#/${r}`} aria-current={route === r ? "page" : undefined}>
                  {ROUTES[r].label}
                </a>
              ))}
          </nav>
          <div className="topbar-end">
            <ThemeToggle />
            <AccountMenu />
          </div>
        </header>
        <GrannyProvider>
          <Screen key={route} />
        </GrannyProvider>
        <NicknameDialog />
      </AuthProvider>
    </ThemeProvider>
  );
}
