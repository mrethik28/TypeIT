import { KeycapGroup } from "../components/Controls";
import { durationLong, durationShort } from "../components/durations";
import { DURATIONS, type Duration } from "../core/shared";

const tests = (n: number) => `${n} ${n === 1 ? "test" : "tests"}`;

export function DurationTabs(props: { value: Duration; onChange: (d: Duration) => void; counts?: Record<number, number> }) {
  return (
    <KeycapGroup
      small
      label="Test length"
      value={props.value}
      onChange={props.onChange}
      options={DURATIONS.map((d) => ({
        value: d,
        cap: durationShort(d),
        label: props.counts ? tests(props.counts[d] ?? 0) : durationLong(d),
        ariaLabel: props.counts ? `${durationLong(d)}, ${tests(props.counts[d] ?? 0)}` : undefined,
      }))}
    />
  );
}
