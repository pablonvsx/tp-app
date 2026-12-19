import type { Queryable } from './database-types';
import { listFactors } from './repositories/activity-factor-repository';
import { isDayCompleted, listCompletedDays } from './repositories/day-repository';
import {
  listHabitCategories,
  type HabitCategoryWithCount,
} from './repositories/habit-category-repository';
import { listChecks } from './repositories/habit-check-repository';
import { listHabits } from './repositories/habit-repository';
import { listMeasurements } from './repositories/measurement-repository';
import { firstMealDate, listMealsInRange } from './repositories/meal-repository';
import { getPlanInEffect } from './repositories/plan-repository';
import { getProfile } from './repositories/profile-repository';
import { getSettings } from './repositories/settings-repository';
import { listStretchLogs, listStretchRoutines } from './repositories/stretch-repository';
import { listWater } from './repositories/water-repository';
import { listWorkoutLogs, listWorkouts } from './repositories/workout-repository';
import { dayBalance, expenditureOn, type BodyData, type DayBalance } from '@/domain/balance';
import { addDays } from '@/domain/dates';
import { suggestFactor, SUGGESTION_RULES, type FactorSuggestion } from '@/domain/factor-suggestion';
import { habitsByCategory, type CategoryHabits } from '@/domain/habit-summary';
import { itemsNutrition } from '@/domain/nutrition';
import { pendingYesterday, type Pending } from '@/domain/pending';
import { RECENT_DAYS, recentPhase, type RecentPhase } from '@/domain/recent-phase';
import type {
  IsoDate,
  Measurement,
  Nutrition,
  Plan,
  StretchLog,
  StretchRoutine,
  WaterLog,
  Workout,
  WorkoutLog,
} from '@/domain/types';

/** Everything the Today screen shows. */
export interface TodayData {
  plan: Plan | null;
  eaten: Nutrition;
  completed: boolean;
  /** Eaten minus the estimated expenditure, or null when it cannot be estimated. */
  balance: DayBalance | null;
  water: WaterLog[];
  /** Archived ones included, to name the logs. */
  workouts: Workout[];
  workoutLogs: WorkoutLog[];
  /** Newest first, to estimate the calories of a workout. */
  measurements: Measurement[];
  /** Archived ones included, to name the logs. */
  stretchRoutines: StretchRoutine[];
  stretchLogs: StretchLog[];
  categories: HabitCategoryWithCount[];
  habitSummary: CategoryHabits[];
  recent: RecentPhase;
  pending: Pending | null;
  suggestion: FactorSuggestion | null;
}

export async function loadToday(db: Queryable, today: IsoDate): Promise<TodayData> {
  const recentStart = addDays(today, -RECENT_DAYS);
  // The longest period any part needs: the factor suggestion looks furthest back.
  const range = { from: addDays(today, -SUGGESTION_RULES.maxDays), to: today };

  const profile = await getProfile(db);
  const measurements = await listMeasurements(db);
  const factors = await listFactors(db);
  const settings = await getSettings(db);
  const meals = await listMealsInRange(db, range);
  const completedDays = new Set(await listCompletedDays(db, range));
  const habits = await listHabits(db);
  const checks = await listChecks(db, { from: recentStart, to: today });
  const categories = await listHabitCategories(db);
  // As far back as the factor suggestion looks: its workouts are part of the expenditure.
  const logs = await listWorkoutLogs(db, { from: range.from, to: today });
  const workouts = await listWorkouts(db, { includeArchived: true });
  const stretchLogs = await listStretchLogs(db, { from: recentStart, to: today });
  const body: BodyData = { profile, measurements, factors, workouts, workoutLogs: logs };

  const eaten = itemsNutrition(
    meals.filter((meal) => meal.date === today).flatMap((meal) => meal.items),
  );

  const intakeByDay = new Map<IsoDate, number>();
  for (const meal of meals) {
    if (meal.items.length === 0) continue;
    intakeByDay.set(meal.date, (intakeByDay.get(meal.date) ?? 0) + itemsNutrition(meal.items).kcal);
  }

  return {
    plan: await getPlanInEffect(db, today),
    eaten,
    completed: await isDayCompleted(db, today),
    balance: dayBalance(eaten.kcal, expenditureOn(body, today), settings.marginKcal),
    water: await listWater(db, today),
    workouts,
    workoutLogs: logs.filter((log) => log.date === today),
    measurements,
    stretchRoutines: await listStretchRoutines(db, { includeArchived: true }),
    stretchLogs: stretchLogs.filter((log) => log.date === today),
    categories,
    habitSummary: habitsByCategory(categories, habits, checks, today),
    recent: recentPhase({
      today,
      meals,
      completedDays,
      body,
      marginKcal: settings.marginKcal,
      workoutLogs: logs,
      stretchLogs,
      habits,
      checks,
    }),
    pending: pendingYesterday({
      today,
      habits,
      checks,
      yesterdayCompleted: completedDays.has(addDays(today, -1)),
      firstMealDate: await firstMealDate(db),
    }),
    suggestion: suggestFactor({
      today,
      intakeByDay,
      completedDays,
      weighIns: measurements,
      profile,
      factors,
      workouts,
      workoutLogs: logs,
      answeredOn: settings.suggestionAnsweredOn,
    }),
  };
}
