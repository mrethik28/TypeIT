import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  appendWords, applyKey, computeResult, createTest, diffToKeys, wordsRemaining,
  type TestResult, type TestState,
} from "../core/engine";
import { pickWords, randomLetterWords } from "../core/words";
import { normalizeTopic, TOPIC_PATTERN } from "../core/shared";
import { KeycapGroup, RulerSlider, Tape, TimerDial, type KeycapOption } from "../components/Controls";
import { DURATION_OPTIONS } from "../components/durations";
import {
  addHistory, bestWpm, loadHistory, loadSettings, saveSettings, type Settings, type WordSource,
} from "../core/storage";
import { COMMON_WORDS } from "../data/commonWords";
import { useGranny, withViewTransition } from "../granny/GrannyContext";
import { resultLine } from "../granny/lines";
import { fetchTopicWords } from "../api";
import { SubmitScore } from "./SubmitScore";
import { useAuth } from "../auth/AuthContext";

const SOURCE_OPTIONS: KeycapOption<WordSource>[] = [
  { value: "common", cap: "Aa", label: "Everyday", hint: "Common English words" },
  { value: "letters", cap: "?x", label: "Gibberish", hint: "Random letters" },
  { value: "topic", cap: "✦", label: "Topic", hint: "Words about any topic, picked by AI" },
];

type Phase = "setup" | "loading" | "running" | "done";
const BATCH = 80;

function makeWords(source: WordSource, pool: string[], avgLen: number, n = BATCH) {
  return source === "letters" ? randomLetterWords(n, avgLen) : pickWords(pool, n, avgLen);
}

export function TestScreen() {
  const { say, peck, setStage } = useGranny();
  const { recordResult } = useAuth();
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
  const [runId, setRunId] = useState(0);
  // Focus the typing input whenever a test begins (after any layout transition).
  useEffect(() => {
    if (runId) inputRef.current?.focus();
  }, [runId]);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  // Granny takes centre stage while you pick settings.
  useLayoutEffect(() => setStage(phase === "setup"), [phase, setStage]);
  useEffect(() => () => setStage(false), [setStage]);

  useEffect(() => say("testSetup"), [say]);
  useEffect(() => saveSettings(settings), [settings]);

  const update = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v }));

  const lastTopic = useRef<string | null>(null);

  // Topic words are fetched once per topic and reused across restarts.
  const start = useCallback(
    async () => {
      let words = COMMON_WORDS;
      let source = settings.source;
      // Leaving the centre stage: animate Granny to the side with the first state change.
      const step = phase === "setup" ? withViewTransition : (fn: () => void) => fn();

      if (source === "topic") {
        const topic = normalizeTopic(settings.topic);
        if (!TOPIC_PATTERN.test(topic)) {
          say("topicInvalid", "scoff");
          return;
        }
        if (lastTopic.current === topic) {
          words = pool;
        } else {
          step(() => {
            setPhase("loading");
            say("topicLoading", "think");
          });
          try {
            words = await fetchTopicWords(topic);
            lastTopic.current = topic;
          } catch {
            say("topicFailed", "scoff");
            source = "common";
            lastTopic.current = null;
          }
        }
      }
      const begin = () => {
        setPool(words);
        setEffectiveSource(source);
        setTest(createTest(makeWords(source, words, settings.avgLen)));
        setResult(null);
        setPhase("running");
        setRunId((n) => n + 1);
        if (source === settings.source) say("testReady");
      };
      if (phaseRef.current === "setup") step(begin);
      else begin();
    },
    [phase, pool, settings, say],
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
    const entry = {
      at: Date.now(), wpm: r.wpm, rawWpm: r.rawWpm, accuracy: r.accuracy, duration: settings.duration,
      source: effectiveSource, ...(effectiveSource === "topic" ? { topic: normalizeTopic(settings.topic) } : {}),
    };
    addHistory(entry);
    recordResult(entry);
    setResult({ r, pb });
    setPhase("done");
    const { key, mood } = resultLine(r.wpm, r.accuracy, pb);
    say(key, mood);
  }, [durationMs, effectiveSource, settings.duration, settings.topic, say, recordResult]);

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

  const locked = phase === "loading" || (phase === "running" && startedAt !== null);
  const live = startedAt !== null && elapsed > 1000 ? computeResult(test, elapsed) : null;
  const running = phase === "running";

  return (
    <section>
      <h1 className={phase === "setup" ? "sr-only" : undefined}>Speed test</h1>
      <fieldset className="deck" disabled={locked}>
        <legend className="sr-only">Test settings</legend>
        <div className="deck-group">
          <Tape id="lbl-source">Words</Tape>
          <KeycapGroup
            label="Words"
            labelledBy="lbl-source"
            options={SOURCE_OPTIONS}
            value={settings.source}
            onChange={(v) => update("source", v)}
            disabled={locked}
          />
        </div>
        <div className="deck-group">
          <Tape id="lbl-len">Word length</Tape>
          <RulerSlider
            labelledBy="lbl-len"
            min={3}
            max={9}
            unit="letters on average"
            value={settings.avgLen}
            onChange={(v) => update("avgLen", v)}
            disabled={locked}
          />
        </div>
        <div className="deck-group">
          <Tape id="lbl-time">Timer</Tape>
          <TimerDial
            labelledBy="lbl-time"
            options={DURATION_OPTIONS}
            value={settings.duration}
            onChange={(v) => update("duration", v)}
            disabled={locked}
          />
        </div>
        {settings.source === "topic" && (
          <div className="deck-group deck-topic">
            <Tape id="lbl-topic">Topic</Tape>
            <input
              className="paper-input"
              aria-labelledby="lbl-topic"
              value={settings.topic}
              maxLength={40}
              placeholder="outer space, cheese, the 1920s…"
              onChange={(e) => update("topic", e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void start()}
            />
          </div>
        )}
        <button type="button" className="return-key" onClick={() => void start()}>
          <span aria-hidden="true">⏎</span> {phase === "setup" ? "Start" : "New test"}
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
