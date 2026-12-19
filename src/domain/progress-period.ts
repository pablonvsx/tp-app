import { addDays, daysBetween, weekdayOf } from './dates';
import type { IsoDate } from './types';

export type Period = '7' | '30' | '90' | 'all';

export interface DateRange {
  from: IsoDate;
  to: IsoDate;
}

/**
 * The last 7, 30 or 90 days ending today, or everything since the first record. Without any
 * record, "all" is just today.
 */
export function periodRange(period: Period, today: IsoDate, firstDate: IsoDate | null): DateRange {
  if (period !== 'all') return { from: addDays(today, 1 - Number(period)), to: today };
  return { from: firstDate !== null && firstDate < today ? firstDate : today, to: today };
}

/** Every date from `from` to `to`, both included. */
export function datesIn({ from, to }: DateRange): IsoDate[] {
  const count = daysBetween(from, to) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, index) => addDays(from, index));
}

/** The week of a date, Sunday to Saturday, as in the calendars. */
export function weekOf(date: IsoDate): DateRange {
  const from = addDays(date, -weekdayOf(date));
  return { from, to: addDays(from, 6) };
}

/** The earliest date among several lists of records, or null when all are empty. */
export function firstRecordDate(
  ...lists: readonly (readonly { date: IsoDate }[])[]
): IsoDate | null {
  let first: IsoDate | null = null;
  for (const list of lists) {
    for (const record of list) {
      if (first === null || record.date < first) first = record.date;
    }
  }
  return first;
}
