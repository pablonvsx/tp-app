import { dayBalance, expenditureOn, type BalanceKind, type BodyData } from './balance';
import { addDays } from './dates';
import { habitsDueOn } from './habit-stats';
import { itemsNutrition } from './nutrition';
import type { Habit, HabitCheck, IsoDate, Meal, StretchLog, WorkoutLog } from './types';

/** How many days the "Recent phase" summary shows, not counting today. */
export const RECENT_DAYS = 7;

/** The days before `today`, oldest first. */
export function previousDays(today: IsoDate, count: number = RECENT_DAYS): IsoDate[] {
  return Array.from({ length: count }, (_, index) => addDays(today, index - count));
}

export interface HabitDay {
  date: IsoDate;
  done: number;
  /** The habits that asked for a mark that day, neutral ones left out. */
  total: number;
}

export function habitDay(
  habits: readonly Pick<Habit, 'id' | 'createdOn' | 'archived'>[],
  checks: readonly Pick<HabitCheck, 'habitId' | 'date' | 'state'>[],
  date: IsoDate,
): HabitDay {
  const due = new Set(habitsDueOn(habits, date).map((habit) => habit.id));
  const marks = checks.filter((check) => check.date === date && due.has(check.habitId));
  const neutral = marks.filter((check) => check.state === 'neutral').length;
  return {
    date,
    done: marks.filter((check) => check.state === 'done').length,
    total: due.size - neutral,
  };
}

export interface DietDay {
  date: IsoDate;
  /** Null when nothing was logged, or the expenditure of the day cannot be estimated. */
  balance: BalanceKind | null;
  /** A day not marked as complete is drawn as an outline. */
  completed: boolean;
}

export interface RecentPhase {
  diet: DietDay[];
  /** Meals rated good, out of the meals that were rated. */
  goodMeals: number;
  ratedMeals: number;
  trained: { date: IsoDate; trained: boolean }[];
  workoutCount: number;
  /** Kept apart from workouts: stretching is its own area. */
  stretched: { date: IsoDate; stretched: boolean }[];
  stretchedDays: number;
  habits: HabitDay[];
  /** Done out of asked over the whole period, from 0 to 1. Null when nothing was asked. */
  habitRate: number | null;
}

export interface RecentPhaseInput {
  today: IsoDate;
  meals: readonly Meal[];
  completedDays: ReadonlySet<IsoDate>;
  body: BodyData;
  marginKcal: number;
  workoutLogs: readonly Pick<WorkoutLog, 'date'>[];
  stretchLogs: readonly Pick<StretchLog, 'date'>[];
  habits: readonly Pick<Habit, 'id' | 'createdOn' | 'archived'>[];
  checks: readonly Pick<HabitCheck, 'habitId' | 'date' | 'state'>[];
}

/** The summary of the previous days shown at the top of Today. */
export function recentPhase(input: RecentPhaseInput): RecentPhase {
  const dates = previousDays(input.today);
  const within = new Set(dates);

  const diet = dates.map((date): DietDay => {
    const items = input.meals.filter((meal) => meal.date === date).flatMap((meal) => meal.items);
    const completed = input.completedDays.has(date);
    // A day with nothing logged has a balance only if the user said it is complete.
    const balance =
      items.length === 0 && !completed
        ? null
        : dayBalance(itemsNutrition(items).kcal, expenditureOn(input.body, date), input.marginKcal);
    return { date, balance: balance?.kind ?? null, completed };
  });

  const rated = input.meals.filter((meal) => within.has(meal.date) && meal.quality !== null);
  const logs = input.workoutLogs.filter((log) => within.has(log.date));
  const trainedDates = new Set(logs.map((log) => log.date));
  const stretchDates = new Set(input.stretchLogs.map((log) => log.date));
  const stretched = dates.map((date) => ({ date, stretched: stretchDates.has(date) }));
  const habits = dates.map((date) => habitDay(input.habits, input.checks, date));
  const done = habits.reduce((sum, day) => sum + day.done, 0);
  const total = habits.reduce((sum, day) => sum + day.total, 0);

  return {
    diet,
    goodMeals: rated.filter((meal) => meal.quality === 'good').length,
    ratedMeals: rated.length,
    trained: dates.map((date) => ({ date, trained: trainedDates.has(date) })),
    workoutCount: logs.length,
    stretched,
    stretchedDays: stretched.filter((day) => day.stretched).length,
    habits,
    habitRate: total === 0 ? null : done / total,
  };
}
