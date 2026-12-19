import { useEffect, useMemo, useState } from "react";
import { DURATIONS, type Duration } from "../core/shared";
import { clearHistory, loadHistory, type HistoryEntry } from "../core/storage";
import { useGranny } from "../granny/GrannyContext";
import { useAuth } from "../auth/AuthContext";
import { clearServerHistory, fetchServerHistory } from "../api";
import { DurationTabs } from "./DurationTabs";

const fmtDate = (t: number) => new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const sourceLabel = (h: HistoryEntry) =>
  h.source === "topic" ? `Topic: ${h.topic}` : h.source === "letters" ? "Random letters" : "Everyday words";

export function HistoryScreen() {
  const { say } = useGranny();
  const { ready, user } = useAuth();
  const signedIn = !!user;
  // null while loading the account's history
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState<Duration | null>(null);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    setError(null);
    if (!signedIn) {
      setHistory(loadHistory());
      return;
    }
    setHistory(null);
    fetchServerHistory()
      .then((h) => alive && setHistory(h))
      .catch((e: Error) => {
        if (!alive) return;
        setError(`Couldn't load your synced history (${e.message}). Showing this browser's instead.`);
        setHistory(loadHistory());
      });
    return () => {
      alive = false;
    };
  }, [ready, signedIn]);

  const count = history?.length ?? 0;
  const loaded = history !== null;
  useEffect(() => {
    if (loaded) say(count ? "history" : "historyEmpty");
  }, [say, count, loaded]);

  const shown = duration ?? history?.at(-1)?.duration ?? 60;
  const rows = useMemo(() => (history ?? []).filter((h) => h.duration === shown), [history, shown]);
  const counts = useMemo(
    () => Object.fromEntries(DURATIONS.map((d) => [d, (history ?? []).filter((h) => h.duration === d).length])),
    [history],
  );

  const clear = async () => {
    const what = signedIn ? "all your test history, on every device" : "all your test history in this browser";
    if (!confirm(`Delete ${what}? This can't be undone.`)) return;
    try {
      if (signedIn) await clearServerHistory();
      clearHistory();
      setHistory([]);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section>
      <h1>Your progress</h1>
      <p className="lede">{signedIn ? "Synced to your account." : "Stored in this browser only. Sign in to keep it on every device."}</p>
      {error && <p className="error" role="alert">{error}</p>}
      {history === null ? (
        <p className="muted">Fetching your records…</p>
      ) : (
        <>
          <DurationTabs value={shown} onChange={setDuration} counts={counts} />
          {rows.length === 0 ? (
            <p className="muted">No {shown}-second tests yet. <a href="#/test">Take one.</a></p>
          ) : (
            <>
              <WpmChart rows={rows} />
              <table className="table">
                <caption className="sr-only">Test history, newest first</caption>
                <thead>
                  <tr><th>When</th><th>Words</th><th className="num">WPM</th><th className="num">Accuracy</th></tr>
                </thead>
                <tbody>
                  {[...rows].reverse().slice(0, 50).map((h) => (
                    <tr key={h.at}>
                      <td>{fmtDate(h.at)}</td><td>{sourceLabel(h)}</td>
                      <td className="num">{h.wpm}</td><td className="num">{h.accuracy}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {count > 0 && <button className="link danger" onClick={clear}>Clear history</button>}
        </>
      )}
    </section>
  );
}

const W = 640, H = 240, PAD = { l: 40, r: 16, t: 16, b: 28 };

function WpmChart({ rows }: { rows: HistoryEntry[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(20, Math.ceil(Math.max(...rows.map((r) => r.wpm)) / 20) * 20);
  const x = (i: number) => PAD.l + (rows.length === 1 ? 0.5 : i / (rows.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const ticks = Array.from({ length: max / 20 + 1 }, (_, i) => i * 20);
  const path = rows.map((r, i) => `${i ? "L" : "M"}${x(i)},${y(r.wpm)}`).join(" ");
  const h = hover !== null ? rows[hover] : null;

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    rows.forEach((_, i) => Math.abs(x(i) - px) < Math.abs(x(best) - px) && (best = i));
    setHover(best);
  };

  return (
    <figure className="chart">
      <figcaption>Words per minute, test by test</figcaption>
      <div className="chart-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`WPM over ${rows.length} tests; best ${Math.max(...rows.map((r) => r.wpm))}`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="grid" />
              <text x={PAD.l - 8} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">{t}</text>
            </g>
          ))}
          <text x={PAD.l} y={H - 6} className="axis">first</text>
          <text x={W - PAD.r} y={H - 6} className="axis" textAnchor="end">latest</text>
          {h && <line x1={x(hover!)} x2={x(hover!)} y1={PAD.t} y2={H - PAD.b} className="crosshair" />}
          <path d={path} className="series" />
          {rows.map((r, i) => (
            <circle key={r.at} cx={x(i)} cy={y(r.wpm)} r={i === hover ? 6 : 4} className="dot" />
          ))}
          <rect
            x={PAD.l - 10} y={0} width={W - PAD.l - PAD.r + 20} height={H}
            fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)}
          />
        </svg>
        {h && (
          <div className="tooltip" style={{ left: `${(x(hover!) / W) * 100}%`, top: `${(y(h.wpm) / H) * 100}%` }}>
            <strong>{h.wpm} wpm</strong>
            <span>{h.accuracy}% accuracy</span>
            <span className="muted">{fmtDate(h.at)}</span>
          </div>
        )}
      </div>
    </figure>
  );
}
