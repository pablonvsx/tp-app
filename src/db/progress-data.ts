import type { Queryable } from './database-types';
import { listFactors } from './repositories/activity-factor-repository';
import { listCompletedDays } from './repositories/day-repository';
import {
  listHabitCategories,
  type HabitCategoryWithCount,
} from './repositories/habit-category-repository';
import { listChecks } from './repositories/habit-check-repository';
import { listHabits } from './repositories/habit-repository';
import { listMeasurements } from './repositories/measurement-repository';
import { listMealsInRange } from './repositories/meal-repository';
import { listPlans } from './repositories/plan-repository';
import { getProfile } from './repositories/profile-repository';
import { getSettings } from './repositories/settings-repository';
import { listStretchLogs } from './repositories/stretch-repository';
import { listWaterInRange } from './repositories/water-repository';
import { listWorkoutLogs, listWorkouts } from './repositories/workout-repository';
import type { BodyData } from '@/domain/balance';
import { firstRecordDate } from '@/domain/progress-period';
import type {
  Habit,
  HabitCheck,
  IsoDate,
  Meal,
  Measurement,
  Plan,
  Profile,
  StretchLog,
  WaterLog,
  Workout,
  WorkoutLog,
} from '@/domain/types';

/** The whole history, read once. The Progress screen picks its periods from it. */
export interface ProgressData {
  meals: Meal[];
  completedDays: Set<IsoDate>;
  plans: Plan[];
  body: BodyData & { profile: Profile | null; measurements: Measurement[] };
  marginKcal: number;
  water: WaterLog[];
  workouts: Workout[];
  workoutLogs: WorkoutLog[];
  stretchLogs: StretchLog[];
  habits: Habit[];
  categories: HabitCategoryWithCount[];
  checks: HabitCheck[];
  /** The first day with any record, for the "All" period. */
  firstDate: IsoDate | null;
}

export async function loadProgress(db: Queryable, today: IsoDate): Promise<ProgressData> {
  const range = { from: '0000-01-01', to: today };

  const meals = await listMealsInRange(db, range);
  const water = await listWaterInRange(db, range);
  const workoutLogs = await listWorkoutLogs(db, range);
  const workouts = await listWorkouts(db, { includeArchived: true });
  const stretchLogs = await listStretchLogs(db, range);
  const checks = await listChecks(db, { to: today });
  const measurements = await listMeasurements(db);

  return {
    meals,
    completedDays: new Set(await listCompletedDays(db, range)),
    plans: await listPlans(db),
    body: {
      profile: await getProfile(db),
      measurements,
      factors: await listFactors(db),
      workouts,
      workoutLogs,
    },
    marginKcal: (await getSettings(db)).marginKcal,
    water,
    workouts,
    workoutLogs,
    stretchLogs,
    habits: await listHabits(db),
    categories: await listHabitCategories(db),
    checks,
    firstDate: firstRecordDate(meals, water, workoutLogs, stretchLogs, checks, measurements),
  };
}
