import { monthOf } from './dates';
import type { Habit, HabitCheck, HabitState, IsoDate, YearMonth } from './types';

type Mark = Pick<HabitCheck, 'date' | 'state'>;

/**
 * Streaks of a habit up to `asOf`: days marked done with no "not done" between them. Neutral
 * and unmarked days neither break a streak nor add to it. `current` is the run that is still
 * going; it is zero right after a "not done".
 */
export function streaks(marks: readonly Mark[], asOf: IsoDate): { current: number; longest: number } {
  const ordered = marks.filter((mark) => mark.date <= asOf).sort((a, b) => a.date.localeCompare(b.date));

  let run = 0;
  let longest = 0;
  for (const mark of ordered) {
    if (mark.state === 'done') {
      run += 1;
      longest = Math.max(longest, run);
    } else if (mark.state === 'not_done') {
      run = 0;
    }
  }
  return { current: run, longest };
}

/** Done out of done plus not done, from 0 to 1. Null when there is nothing to count. */
export function completionRate(marks: readonly Mark[]): number | null {
  const done = marks.filter((mark) => mark.state === 'done').length;
  const notDone = marks.filter((mark) => mark.state === 'not_done').length;
  return done + notDone === 0 ? null : done / (done + notDone);
}

/** The completion rate of one month. */
export function monthCompletionRate(marks: readonly Mark[], month: YearMonth): number | null {
  return completionRate(marks.filter((mark) => monthOf(mark.date) === month));
}

/** "80%", or an en dash when there is no rate yet. */
export function formatPercent(rate: number | null): string {
  return rate === null ? '–' : `${Math.round(rate * 100)}%`;
}

/** The habits that ask for a mark on `date`: not archived and already created. */
export function habitsDueOn<T extends Pick<Habit, 'createdOn' | 'archived'>>(
  habits: readonly T[],
  date: IsoDate,
): T[] {
  return habits.filter((habit) => !habit.archived && habit.createdOn <= date);
}

/** A mark for each date, for the calendar. */
export function stateByDate(marks: readonly Mark[]): Map<IsoDate, HabitState> {
  return new Map(marks.map((mark) => [mark.date, mark.state]));
}
