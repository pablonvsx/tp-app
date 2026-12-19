import type { StretchLog } from './types';

/** The number of different days with at least one stretching log. */
export function stretchedDays(logs: readonly Pick<StretchLog, 'date'>[]): number {
  return new Set(logs.map((log) => log.date)).size;
}

/** "5 days stretched", "1 day stretched" or "No days stretched". */
export function stretchedDaysLabel(days: number): string {
  if (days === 0) return 'No days stretched';
  return `${days} ${days === 1 ? 'day' : 'days'} stretched`;
}

/** How many sessions a day had, for the calendar. */
export function stretchCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'stretch' : 'stretches'}`;
}

/** "15 min", or null when the session was not timed. */
export function describeStretchLog(log: Pick<StretchLog, 'durationMin'>): string | null {
  return log.durationMin === null ? null : `${log.durationMin} min`;
}
