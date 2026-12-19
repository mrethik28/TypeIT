import { DURATIONS, type Duration } from "../core/shared";

export const durationShort = (d: Duration) => (d < 60 ? `${d}s` : `${d / 60}m`);
export const durationLong = (d: Duration) => (d < 60 ? `${d} seconds` : d === 60 ? "1 minute" : `${d / 60} minutes`);

export const DURATION_OPTIONS = DURATIONS.map((d) => ({ value: d, label: durationShort(d), long: durationLong(d) }));
