import { habitsDueOn } from './habit-stats';
import type { Habit, HabitCategory, HabitCheck, IsoDate } from './types';

/** How the habits of one category stand on a day. */
export interface CategoryHabits {
  categoryId: string;
  name: string;
  done: number;
  notDone: number;
  neutral: number;
  /** Asked that day and not marked yet. */
  left: number;
}

/** One entry per category with habits to check on the day, in the order of the categories. */
export function habitsByCategory(
  categories: readonly Pick<HabitCategory, 'id' | 'name'>[],
  habits: readonly Pick<Habit, 'id' | 'categoryId' | 'createdOn' | 'archived'>[],
  checks: readonly Pick<HabitCheck, 'habitId' | 'date' | 'state'>[],
  date: IsoDate,
): CategoryHabits[] {
  const due = habitsDueOn(habits, date);
  const stateByHabit = new Map(
    checks.filter((check) => check.date === date).map((check) => [check.habitId, check.state]),
  );

  return categories.flatMap((category) => {
    const states = due
      .filter((habit) => habit.categoryId === category.id)
      .map((habit) => stateByHabit.get(habit.id));
    if (states.length === 0) return [];
    return [
      {
        categoryId: category.id,
        name: category.name,
        done: states.filter((state) => state === 'done').length,
        notDone: states.filter((state) => state === 'not_done').length,
        neutral: states.filter((state) => state === 'neutral').length,
        left: states.filter((state) => state === undefined).length,
      },
    ];
  });
}

/** "2 left", or once everything is marked, "3 done · 1 not done · 1 neutral". */
export function describeCategoryHabits(summary: CategoryHabits): string {
  if (summary.left > 0) return `${summary.left} left`;
  return [
    summary.done > 0 ? `${summary.done} done` : null,
    summary.notDone > 0 ? `${summary.notDone} not done` : null,
    summary.neutral > 0 ? `${summary.neutral} neutral` : null,
  ]
    .filter((part) => part !== null)
    .join(' · ');
}
