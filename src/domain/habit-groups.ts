import type { Habit, HabitCategory } from './types';

export interface HabitGroup<C, H> {
  /** Null for habits whose category is not in the list. */
  category: C | null;
  habits: H[];
}

/**
 * The habits under their categories, in the order both lists come in. Categories with no habit
 * are left out, and habits without a known category close the list.
 */
export function groupByCategory<
  C extends Pick<HabitCategory, 'id'>,
  H extends Pick<Habit, 'categoryId'>,
>(habits: readonly H[], categories: readonly C[]): HabitGroup<C, H>[] {
  const groups: HabitGroup<C, H>[] = categories.map((category) => ({
    category,
    habits: habits.filter((habit) => habit.categoryId === category.id),
  }));
  const known = new Set(categories.map((category) => category.id));
  groups.push({ category: null, habits: habits.filter((habit) => !known.has(habit.categoryId)) });

  return groups.filter((group) => group.habits.length > 0);
}
