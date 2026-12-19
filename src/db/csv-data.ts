import type { Queryable } from './database-types';
import { listCompletedDays } from './repositories/day-repository';
import { listFoods } from './repositories/food-repository';
import { listHabitCategories } from './repositories/habit-category-repository';
import { listChecks } from './repositories/habit-check-repository';
import { listHabits } from './repositories/habit-repository';
import { listMeasurements } from './repositories/measurement-repository';
import { listMealsInRange } from './repositories/meal-repository';
import { listMealTypes } from './repositories/meal-type-repository';
import { listStretchLogs, listStretchRoutines } from './repositories/stretch-repository';
import { listWaterInRange } from './repositories/water-repository';
import { listWorkoutLogs, listWorkouts } from './repositories/workout-repository';
import {
  bodyCsv,
  dietCsv,
  habitsCsv,
  stretchingCsv,
  waterCsv,
  workoutsCsv,
  type CsvArea,
} from '@/domain/csv-export';

const EVERYTHING = { from: '0000-01-01', to: '9999-12-31' };

/** The CSV text of one area, with its whole history. */
export async function buildCsv(db: Queryable, area: CsvArea): Promise<string> {
  switch (area) {
    case 'diet':
      return dietCsv({
        meals: await listMealsInRange(db, EVERYTHING),
        mealTypes: await listMealTypes(db),
        foods: await listFoods(db),
        completedDays: new Set(await listCompletedDays(db, EVERYTHING)),
      });
    case 'water':
      return waterCsv(await listWaterInRange(db, EVERYTHING));
    case 'workouts':
      return workoutsCsv(
        (await listWorkoutLogs(db, EVERYTHING)).reverse(),
        await listWorkouts(db, { includeArchived: true }),
      );
    case 'stretching':
      return stretchingCsv(
        (await listStretchLogs(db, EVERYTHING)).reverse(),
        await listStretchRoutines(db, { includeArchived: true }),
      );
    case 'habits':
      return habitsCsv({
        checks: await listChecks(db),
        habits: await listHabits(db, { includeArchived: true }),
        categories: await listHabitCategories(db),
      });
    case 'body':
      return bodyCsv(await listMeasurements(db));
  }
}
