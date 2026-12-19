import { addDays } from './dates';
import { habitsDueOn } from './habit-stats';
import type { Habit, HabitCheck, IsoDate } from './types';

export interface Pending {
  date: IsoDate;
  uncheckedHabits: number;
  dietIncomplete: boolean;
}

export interface PendingInput {
  today: IsoDate;
  habits: readonly Pick<Habit, 'id' | 'createdOn' | 'archived'>[];
  checks: readonly Pick<HabitCheck, 'habitId' | 'date'>[];
  yesterdayCompleted: boolean;
  /**
   * The first day with any meal logged, or null when none ever was. Before the user starts
   * logging food there is no diet to complete, so nothing is asked.
   */
  firstMealDate: IsoDate | null;
}

/** What was left open on the previous day, or null when nothing was. */
export function pendingYesterday(input: PendingInput): Pending | null {
  const date = addDays(input.today, -1);
  const marked = new Set(
    input.checks.filter((check) => check.date === date).map((check) => check.habitId),
  );
  const uncheckedHabits = habitsDueOn(input.habits, date).filter(
    (habit) => !marked.has(habit.id),
  ).length;
  const dietIncomplete =
    input.firstMealDate !== null && input.firstMealDate <= date && !input.yesterdayCompleted;

  if (uncheckedHabits === 0 && !dietIncomplete) return null;
  return { date, uncheckedHabits, dietIncomplete };
}
