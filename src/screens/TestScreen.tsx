import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  appendWords, applyKey, computeResult, createTest, diffToKeys, wordsRemaining,
  type TestResult, type TestState,
} from "../core/engine";
import { pickWords, randomLetterWords } from "../core/words";
import { DURATIONS, normalizeTopic, TOPIC_PATTERN, type Duration } from "../core/shared";
import {
  addHistory, bestWpm, loadHistory, loadSettings, saveSettings, type Settings, type WordSource,
} from "../core/storage";
import { COMMON_WORDS } from "../data/commonWords";
import { useGranny } from "../granny/GrannyContext";
import { LINES, resultLine } from "../granny/lines";
import { fetchTopicWords } from "../api";
import { SubmitScore } from "./SubmitScore";

type Phase = "setup" | "loading" | "running" | "done";
const BATCH = 80;

function makeWords(source: WordSource, pool: string[], avgLen: number, n = BATCH) {
  return source === "letters" ? randomLetterWords(n, avgLen) : pickWords(pool, n, avgLen);
}

export function TestScreen() {
  const { say, peck } = useGranny();
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [phase, setPhase] = useState<Phase>("setup");
  const [test, setTest] = useState<TestState>(() => createTest([]));
  const [pool, setPool] = useState<string[]>(COMMON_WORDS);
  const [effectiveSource, setEffectiveSource] = useState<WordSource>("common");
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<{ r: TestResult; pb: boolean } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const testRef = useRef(test);
  testRef.current = test;

  useEffect(() => say(LINES.testSetup), [say]);
  useEffect(() => saveSettings(settings), [settings]);

  const update = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v }));

  const lastTopic = useRef<string | null>(null);

  // Topic words are fetched once per topic and reused across restarts.
  const start = useCallback(
    async () => {
      let words = COMMON_WORDS;
      let source = settings.source;
      if (source === "topic") {
        const topic = normalizeTopic(settings.topic);
        if (!TOPIC_PATTERN.test(topic)) {
          say("A topic, dear. Two to forty letters. It's not complicated.", "scoff");
          return;
        }
        if (lastTopic.current === topic) {
          words = pool;
        } else {
          setPhase("loading");
          say(LINES.topicLoading, "think");
          try {
            words = await fetchTopicWords(topic);
            lastTopic.current = topic;
          } catch {
            say(LINES.topicFailed, "scoff");
            source = "common";
            lastTopic.current = null;
          }
        }
      }
      setPool(words);
      setEffectiveSource(source);
      setTest(createTest(makeWords(source, words, settings.avgLen)));
      setResult(null);
      setPhase("running");
      if (source === settings.source) say(LINES.testReady);
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [pool, settings, say],
  );

  // clock
  const startedAt = test.startedAt;
  const durationMs = settings.duration * 1000;
  useEffect(() => {
    if (phase !== "running" || startedAt === null) return;
    const id = window.setInterval(() => setNow(performance.now()), 100);
    return () => window.clearInterval(id);
  }, [phase, startedAt]);

  const finish = useCallback(() => {
    const r = computeResult(testRef.current, durationMs);
    const history = loadHistory();
    const prevBest = bestWpm(history, settings.duration, effectiveSource);
    const pb = history.length > 0 && r.wpm > prevBest;
    addHistory({
      at: Date.now(), wpm: r.wpm, rawWpm: r.rawWpm, accuracy: r.accuracy, duration: settings.duration,
      source: effectiveSource, topic: effectiveSource === "topic" ? normalizeTopic(settings.topic) : undefined,
    });
    setResult({ r, pb });
    setPhase("done");
    const { line, mood } = resultLine(r.wpm, r.accuracy, pb);
    say(line, mood);
  }, [durationMs, effectiveSource, settings.duration, settings.topic, say]);

  const elapsed = startedAt === null ? 0 : Math.max(0, now - startedAt);
  const remaining = Math.max(0, durationMs - elapsed);
  useEffect(() => {
    if (phase === "running" && startedAt !== null && remaining <= 0) finish();
  }, [phase, startedAt, remaining, finish]);

  const onInput = (value: string) => {
    if (phase !== "running") return;
    let s = testRef.current;
    const t = performance.now();
    for (const k of diffToKeys(s.current, value)) s = applyKey(s, k, t);
    if (wordsRemaining(s) < 30) s = appendWords(s, makeWords(effectiveSource, pool, settings.avgLen));
    if (s.startedAt !== null && testRef.current.startedAt === null) setNow(t);
    setTest(s);
    peck();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      void start();
    }
  };

  const live = startedAt !== null && elapsed > 1000 ? computeResult(test, elapsed) : null;
  const running = phase === "running";

  return (
    <section>
      <h1>Speed test</h1>
      <fieldset className="settings" disabled={phase === "loading" || (running && startedAt !== null)}>
        <legend className="sr-only">Test settings</legend>
        <label>
          Words
          <select value={settings.source} onChange={(e) => update("source", e.target.value as WordSource)}>
            <option value="common">Everyday words</option>
            <option value="letters">Random letters</option>
            <option value="topic">Topic (AI)</option>
          </select>
        </label>
        {settings.source === "topic" && (
          <label>
            Topic
            <input
              value={settings.topic}
              maxLength={40}
              placeholder="e.g. outer space"
              onChange={(e) => update("topic", e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void start()}
            />
          </label>
        )}
        <label>
          Avg. word length
          <select value={settings.avgLen} onChange={(e) => update("avgLen", Number(e.target.value))}>
            {[3, 4, 5, 6, 7, 8, 9].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Time
          <select value={settings.duration} onChange={(e) => update("duration", Number(e.target.value) as Duration)}>
            {DURATIONS.map((d) => (
              <option key={d} value={d}>{d < 60 ? `${d} s` : `${d / 60} min`}</option>
            ))}
          </select>
        </label>
        <button className="primary" onClick={() => void start()}>
          {phase === "setup" ? "Start" : "New test"}
        </button>
      </fieldset>

      {phase === "loading" && <p className="muted">Fetching words…</p>}

      {running && (
        <>
          <div className="stats-row" aria-live="off">
            <span className="timer">{Math.ceil(remaining / 1000)}s</span>
            <span>{live ? `${Math.round(live.wpm)} wpm` : startedAt === null ? "Clock starts when you type" : ""}</span>
            <span className="muted small">Esc: reshuffle</span>
          </div>
          <WordStream test={test} onFocus={() => inputRef.current?.focus()} />
          <input
            ref={inputRef}
            className="type-input"
            aria-label="Type the highlighted word, then press space"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={test.current}
            onChange={(e) => onInput(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </>
      )}

      {phase === "done" && result && (
        <div className="results" role="status">
          <h2>{result.pb ? "New personal best!" : "Time's up"}</h2>
          <dl className="result-grid">
            <div><dt>WPM</dt><dd className="big">{result.r.wpm}</dd></div>
            <div><dt>Accuracy</dt><dd className="big">{result.r.accuracy}%</dd></div>
            <div><dt>Raw WPM</dt><dd>{result.r.rawWpm}</dd></div>
            <div><dt>Words</dt><dd>{result.r.correctWords} right · {result.r.incorrectWords} wrong</dd></div>
          </dl>
          <div className="row">
            <button className="primary" onClick={() => void start()} autoFocus>Try again</button>
            <a href="#/history" className="button">See progress</a>
          </div>
          {effectiveSource === "common" ? (
            <SubmitScore wpm={result.r.wpm} accuracy={result.r.accuracy} duration={settings.duration} />
          ) : (
            <p className="muted small">Only "Everyday words" tests go on the leaderboard, to keep it fair.</p>
          )}
        </div>
      )}
    </section>
  );
}

function WordStream({ test, onFocus }: { test: TestState; onFocus: () => void }) {
  const curIdx = test.committed.length;
  const curRef = useRef<HTMLSpanElement>(null);
  const [offset, setOffset] = useState(0);

  useLayoutEffect(() => {
    const el = curRef.current;
    if (!el) return;
    // keep the current word on the second visible line
    // .words-inner is position:relative, so offsetTop is measured from it
    setOffset(Math.max(0, el.offsetTop - el.offsetHeight));
  }, [curIdx]);

  // only render words near the cursor to keep things snappy
  const from = Math.max(0, curIdx - 60);
  return (
    <div className="words" onClick={onFocus} aria-hidden="true">
      <div className="words-inner" style={{ transform: `translateY(${-offset}px)` }}>
        {test.words.slice(from, curIdx + 60).map((w, j) => {
          const i = from + j;
          if (i < curIdx) {
            const ok = test.committed[i] === w;
            return <span key={i} className={`word ${ok ? "done" : "wrong"}`}>{w}</span>;
          }
          if (i > curIdx) return <span key={i} className="word">{w}</span>;
          const typed = test.current;
          const extra = typed.slice(w.length);
          return (
            <span key={i} ref={curRef} className="word current">
              {[...w].map((ch, k) => (
                <span
                  key={k}
                  className={k < typed.length ? (typed[k] === ch ? "ok" : "bad") : k === typed.length ? "caret" : ""}
                >
                  {ch}
                </span>
              ))}
              {extra && <span className="bad extra">{extra}</span>}
              {typed.length >= w.length && <span className="caret caret-end"> </span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}
