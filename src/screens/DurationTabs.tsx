import { DURATIONS, type Duration } from "../core/shared";

export function DurationTabs(props: { value: Duration; onChange: (d: Duration) => void; counts?: Record<number, number> }) {
  return (
    <div className="tabs" role="group" aria-label="Test length">
      {DURATIONS.map((d) => (
        <button key={d} aria-pressed={props.value === d} onClick={() => props.onChange(d)}>
          {d < 60 ? `${d} s` : `${d / 60} min`}
          {props.counts && <span className="count">{props.counts[d] ?? 0}</span>}
        </button>
      ))}
    </div>
  );
}
