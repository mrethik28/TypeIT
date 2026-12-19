import { useRef, type ReactNode } from "react";

/** Embossed label-maker tape. */
export function Tape({ children, as: As = "span", id }: { children: ReactNode; as?: "span" | "h2"; id?: string }) {
  return (
    <As className="tape" id={id}>
      {children}
    </As>
  );
}

export interface KeycapOption<T> {
  value: T;
  cap: string;
  label: string;
  hint?: string;
  /** Accessible name when the visible label alone isn't enough. */
  ariaLabel?: string;
}

/** A radio group drawn as round typewriter keys. Arrow keys move between them. */
export function KeycapGroup<T extends string | number>(props: {
  label: string;
  labelledBy?: string;
  options: KeycapOption<T>[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
  small?: boolean;
}) {
  const { options, value, onChange, disabled } = props;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));

  const onKeyDown = (e: React.KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d || disabled) return;
    e.preventDefault();
    const n = (idx + d + options.length) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={props.labelledBy ? undefined : props.label}
      aria-labelledby={props.labelledBy}
      className={`keycaps${props.small ? " small" : ""}`}
      onKeyDown={onKeyDown}
    >
      {options.map((o, i) => (
        <button
          key={String(o.value)}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={i === idx}
          tabIndex={i === idx ? 0 : -1}
          disabled={disabled}
          className="keycap"
          aria-label={o.ariaLabel}
          title={o.hint}
          onClick={() => onChange(o.value)}
        >
          <span className="cap" aria-hidden="true">{o.cap}</span>
          <span className="cap-label">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** A kitchen-timer dial. Behaves as a slider: arrow keys, or click a mark. */
export function TimerDial<T extends number>(props: {
  labelledBy: string;
  options: { value: T; label: string; long: string }[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  const { options, value, onChange, disabled } = props;
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const angles = options.map((_, i) => -66 + (132 * i) / (options.length - 1));
  const set = (i: number) => !disabled && onChange(options[Math.min(options.length - 1, Math.max(0, i))].value);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (e.key === "Home") set(0);
    else if (e.key === "End") set(options.length - 1);
    else if (d) set(idx + d);
    else return;
    e.preventDefault();
  };

  const polar = (deg: number, r: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: 70 + r * Math.cos(rad), y: 74 + r * Math.sin(rad) };
  };

  return (
    <div
      className={`dial${disabled ? " is-disabled" : ""}`}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-labelledby={props.labelledBy}
      aria-valuemin={0}
      aria-valuemax={options.length - 1}
      aria-valuenow={idx}
      aria-valuetext={options[idx].long}
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
    >
      <svg viewBox="-12 0 164 120" aria-hidden="true">
        <circle cx="70" cy="74" r="52" className="dial-face" />
        {Array.from({ length: 25 }, (_, i) => {
          const a = -66 + (132 * i) / 24;
          const p1 = polar(a, 46), p2 = polar(a, i % 8 === 0 ? 39 : 42);
          return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className="dial-tick" />;
        })}
        {options.map((o, i) => {
          const p = polar(angles[i], 67);
          return (
            <g key={o.value} className={`dial-mark${i === idx ? " on" : ""}`} onClick={() => set(i)}>
              <circle cx={p.x} cy={p.y} r="11" className="dial-hit" />
              <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central">{o.label}</text>
            </g>
          );
        })}
        <g className="dial-knob" style={{ transform: `rotate(${angles[idx]}deg)` }} onClick={() => set((idx + 1) % options.length)}>
          <circle cx="70" cy="74" r="28" className="knob-body" />
          <rect x="66" y="44" width="8" height="34" rx="4" className="knob-grip" />
          <path d="M70 38 L65 47 H75 Z" className="knob-pointer" />
        </g>
      </svg>
    </div>
  );
}

/** A range input styled like a typewriter's margin scale. */
export function RulerSlider(props: {
  labelledBy: string;
  min: number;
  max: number;
  value: number;
  onChange: (v: number) => void;
  unit: string;
  disabled?: boolean;
}) {
  const ticks = Array.from({ length: props.max - props.min + 1 }, (_, i) => props.min + i);
  return (
    <div className="ruler">
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={1}
        value={props.value}
        disabled={props.disabled}
        aria-labelledby={props.labelledBy}
        aria-valuetext={`${props.value} ${props.unit}`}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
      <div className="ruler-scale" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} className={t === props.value ? "on" : ""}>{t}</span>
        ))}
      </div>
    </div>
  );
}
