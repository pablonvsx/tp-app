import { addDays } from './dates';
import type { IsoDate } from './types';

export interface DatedValue {
  date: IsoDate;
  value: number;
}

/** One value per date, the average of its entries, oldest first. */
export function dailyAverage(entries: readonly DatedValue[]): DatedValue[] {
  const byDate = new Map<IsoDate, number[]>();
  for (const entry of entries) byDate.set(entry.date, [...(byDate.get(entry.date) ?? []), entry.value]);

  return [...byDate]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, values]) => ({
      date,
      value: values.reduce((sum, value) => sum + value, 0) / values.length,
    }));
}

/**
 * For each day with an entry, the average of the days from `windowDays - 1` before it up to it.
 * The window counts calendar days, so missing days do not stretch it.
 */
export function movingAverage(entries: readonly DatedValue[], windowDays = 7): DatedValue[] {
  const days = dailyAverage(entries);
  return days.map(({ date }) => {
    const from = addDays(date, 1 - windowDays);
    const window = days.filter((day) => day.date >= from && day.date <= date);
    return { date, value: window.reduce((sum, day) => sum + day.value, 0) / window.length };
  });
}
