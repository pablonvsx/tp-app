import { completionRate, streaks } from './habit-stats';
import type { Habit, HabitCategory, HabitCheck, HabitState, IsoDate } from './types';

/** `none` is a day before the habit existed; `empty` is a day with no mark. */
export type HeatCell = HabitState | 'empty' | 'none';

export interface HabitTotals {
  done: number;
  notDone: number;
  /** Done out of done plus not done, null when there is nothing to count. */
  rate: number | null;
}

export interface HabitProgress extends HabitTotals {
  habitId: string;
  name: string;
  /** Streaks count the whole history, not only the period. */
  currentStreak: number;
  longestStreak: number;
  /** One cell per date of the period. */
  cells: HeatCell[];
}

export interface CategoryProgress extends HabitTotals {
  categoryId: string;
  name: string;
  color: string;
}

export interface HabitsSummary extends HabitTotals {
  categories: CategoryProgress[];
  habits: HabitProgress[];
}

export interface HabitsInput {
  dates: readonly IsoDate[];
  today: IsoDate;
  /** Habits not archived. */
  habits: readonly Pick<Habit, 'id' | 'categoryId' | 'name' | 'createdOn'>[];
  categories: readonly Pick<HabitCategory, 'id' | 'name' | 'color'>[];
  /** Every mark, not only the period's. */
  checks: readonly Pick<HabitCheck, 'habitId' | 'date' | 'state'>[];
}

function totals(marks: readonly Pick<HabitCheck, 'date' | 'state'>[]): HabitTotals {
  return {
    done: marks.filter((mark) => mark.state === 'done').length,
    notDone: marks.filter((mark) => mark.state === 'not_done').length,
    rate: completionRate(marks),
  };
}

export function habitsSummary(input: HabitsInput): HabitsSummary {
  const inPeriod = new Set(input.dates);
  const habitIds = new Set(input.habits.map((habit) => habit.id));
  const periodChecks = input.checks.filter(
    (check) => inPeriod.has(check.date) && habitIds.has(check.habitId),
  );

  const habits = input.habits.map((habit): HabitProgress => {
    const all = input.checks.filter((check) => check.habitId === habit.id);
    const states = new Map(all.map((check) => [check.date, check.state]));
    const streak = streaks(all, input.today);
    return {
      habitId: habit.id,
      name: habit.name,
      ...totals(all.filter((check) => inPeriod.has(check.date))),
      currentStreak: streak.current,
      longestStreak: streak.longest,
      cells: input.dates.map(
        (date) => states.get(date) ?? (date < habit.createdOn ? 'none' : 'empty'),
      ),
    };
  });

  const categories = input.categories.flatMap((category): CategoryProgress[] => {
    const ids = new Set(
      input.habits.filter((habit) => habit.categoryId === category.id).map((habit) => habit.id),
    );
    if (ids.size === 0) return [];
    return [
      {
        categoryId: category.id,
        name: category.name,
        color: category.color,
        ...totals(periodChecks.filter((check) => ids.has(check.habitId))),
      },
    ];
  });

  return { ...totals(periodChecks), categories, habits };
}
