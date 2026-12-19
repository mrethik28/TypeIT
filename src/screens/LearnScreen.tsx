import { useEffect, useRef, useState } from "react";
import { FINGER_OF, fingerLabel, ROWS, type Finger } from "../core/keyboard";
import { pickWords } from "../core/words";
import { COMMON_WORDS } from "../data/commonWords";
import { useGranny } from "../granny/GrannyContext";

const nextWord = () => pickWords(COMMON_WORDS, 1, 4)[0];

export function LearnScreen() {
  const { say, peck } = useGranny();
  const [word, setWord] = useState(nextWord);
  const [typed, setTyped] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [stats, setStats] = useState({ words: 0, keys: 0, errors: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  // True while Granny's bubble is still telling you off for a wrong key.
  const scolding = useRef(false);

  useEffect(() => say("learnIntro"), [say]);
  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => {
    if (stats.words > 0 && stats.words % 5 === 0) {
      scolding.current = false;
      say("learnTips");
    }
  }, [stats.words, say]);

  const done = typed.length === word.length;
  const target = done ? " " : word[typed.length];
  const finger: Finger = FINGER_OF[target];

  const press = (ch: string) => {
    peck();
    if (ch === target) {
      if (scolding.current) {
        scolding.current = false;
        say("learnFixed");
      }
      setStats((s) => ({ ...s, keys: s.keys + 1 }));
      if (done) {
        setWord(nextWord());
        setTyped("");
        setStats((s) => ({ ...s, words: s.words + 1 }));
      } else setTyped(typed + ch);
      return;
    }
    if (stats.errors % 3 === 0) {
      say("learnMistake", "scoff");
      scolding.current = true;
    }
    setStats((s) => ({ ...s, keys: s.keys + 1, errors: s.errors + 1 }));
    setFlash(ch);
    window.setTimeout(() => setFlash(null), 250);
  };

  const accuracy = stats.keys ? Math.round(((stats.keys - stats.errors) / stats.keys) * 100) : 100;

  return (
    <section>
      <h1>Learn to type</h1>
      <p className="lede">
        Type each word. Wrong keys don't count. Press <kbd>space</kbd> after each word.
      </p>

      <div className="learn-word" onClick={() => inputRef.current?.focus()} aria-hidden="true">
        {[...word].map((ch, i) => (
          <span key={i} className={i < typed.length ? "ok" : i === typed.length ? "caret" : ""}>
            {ch}
          </span>
        ))}
        <span className={done ? "caret space-hint" : "space-hint"}>␣</span>
      </div>
      <p className="next-key" aria-live="polite">
        Next: <kbd>{target === " " ? "space" : target}</kbd> with your <strong>{fingerLabel(finger)}</strong>
      </p>

      <input
        ref={inputRef}
        className="type-input"
        aria-label={`Type the word ${word}`}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        value=""
        onChange={(e) => [...e.target.value.toLowerCase()].forEach(press)}
      />

      <Keyboard target={target} flash={flash} />
      <p className="muted">
        {stats.words} words · {accuracy}% accuracy
      </p>
    </section>
  );
}

function Keyboard({ target, flash }: { target: string; flash: string | null }) {
  return (
    <div className="keyboard" aria-hidden="true">
      {ROWS.map((row, r) => (
        <div key={r} className="kb-row" style={{ paddingLeft: `${r * 1.1}rem` }}>
          {row.map((k) => (
            <span
              key={k}
              className={[
                "key", `f-${FINGER_OF[k]}`, k === target && "target", k === flash && "flash",
                (k === "f" || k === "j") && "bump",
              ].filter(Boolean).join(" ")}
            >
              {k}
            </span>
          ))}
        </div>
      ))}
      <div className="kb-row">
        <span className={`key space f-thumb ${target === " " ? "target" : ""} ${flash === " " ? "flash" : ""}`}>space</span>
      </div>
    </div>
  );
}
