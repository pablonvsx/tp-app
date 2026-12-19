import { toCsv } from './csv';
import { itemNutrition } from './nutrition';
import {
  CIRCUMFERENCE_KEYS,
  type Food,
  type Habit,
  type HabitCategory,
  type HabitCheck,
  type IsoDate,
  type Meal,
  type MealType,
  type Measurement,
  type StretchLog,
  type StretchRoutine,
  type WaterLog,
  type Workout,
  type WorkoutLog,
} from './types';

/*
 * One spreadsheet per area, with the column names in English snake_case. Dates are ISO dates
 * and decimals use a point.
 */

export type CsvArea = 'diet' | 'water' | 'workouts' | 'stretching' | 'habits' | 'body';

const oneDecimal = (value: number | null) => (value === null ? null : Math.round(value * 10) / 10);

/** One row per logged item. */
export function dietCsv(input: {
  meals: readonly Meal[];
  mealTypes: readonly Pick<MealType, 'id' | 'name'>[];
  foods: readonly Pick<Food, 'id' | 'name' | 'unit'>[];
  completedDays: ReadonlySet<IsoDate>;
}): string {
  const types = new Map(input.mealTypes.map((type) => [type.id, type.name]));
  const foods = new Map(input.foods.map((food) => [food.id, food]));

  return toCsv(
    [
      'date',
      'time',
      'meal',
      'food',
      'quantity',
      'unit',
      'kcal',
      'protein_g',
      'carbohydrate_g',
      'fat_g',
      'fiber_g',
      'quality',
      'note',
      'day_complete',
    ],
    input.meals.flatMap((meal) =>
      meal.items.map((item) => {
        const food = foods.get(item.foodId);
        const eaten = itemNutrition(item);
        return [
          meal.date,
          meal.time,
          types.get(meal.mealTypeId) ?? '',
          food?.name ?? '',
          item.quantity,
          food?.unit ?? '',
          oneDecimal(eaten.kcal),
          oneDecimal(eaten.protein),
          oneDecimal(eaten.carbohydrate),
          oneDecimal(eaten.fat),
          oneDecimal(eaten.fiber),
          meal.quality,
          meal.note,
          input.completedDays.has(meal.date) ? 'yes' : 'no',
        ];
      }),
    ),
  );
}

export function waterCsv(logs: readonly WaterLog[]): string {
  return toCsv(
    ['date', 'time', 'ml'],
    logs.map((log) => [log.date, log.time, log.ml]),
  );
}

export function workoutsCsv(
  logs: readonly WorkoutLog[],
  workouts: readonly Workout[],
): string {
  const byId = new Map(workouts.map((workout) => [workout.id, workout]));

  return toCsv(
    [
      'date',
      'workout',
      'type',
      'cardio_mode',
      'duration_min',
      'distance_km',
      'effort',
      'active_kcal_reported',
      'note',
    ],
    logs.map((log) => {
      const workout = byId.get(log.workoutId);
      return [
        log.date,
        workout?.name ?? '',
        workout?.type ?? '',
        workout?.cardioMode ?? null,
        log.durationMin,
        log.distanceKm,
        log.effort,
        log.activeKcal,
        log.note,
      ];
    }),
  );
}

export function stretchingCsv(
  logs: readonly StretchLog[],
  routines: readonly Pick<StretchRoutine, 'id' | 'name'>[],
): string {
  const names = new Map(routines.map((routine) => [routine.id, routine.name]));

  return toCsv(
    ['date', 'routine', 'duration_min', 'note'],
    logs.map((log) => [log.date, names.get(log.routineId) ?? '', log.durationMin, log.note]),
  );
}

export function habitsCsv(input: {
  checks: readonly HabitCheck[];
  habits: readonly Pick<Habit, 'id' | 'name' | 'categoryId'>[];
  categories: readonly Pick<HabitCategory, 'id' | 'name'>[];
}): string {
  const habits = new Map(input.habits.map((habit) => [habit.id, habit]));
  const categories = new Map(input.categories.map((category) => [category.id, category.name]));

  return toCsv(
    ['date', 'category', 'habit', 'state', 'comment'],
    input.checks.map((check) => {
      const habit = habits.get(check.habitId);
      return [
        check.date,
        categories.get(habit?.categoryId ?? '') ?? '',
        habit?.name ?? '',
        check.state,
        check.comment,
      ];
    }),
  );
}

const snake = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** The stored measurements, oldest first. Calculated values are left out. */
export function bodyCsv(entries: readonly Measurement[]): string {
  return toCsv(
    [
      'date',
      'weight_kg',
      ...CIRCUMFERENCE_KEYS.map((key) => `${snake(key)}_cm`),
      'body_fat_reported_percent',
      'body_fat_source',
    ],
    [...entries]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((entry) => [
        entry.date,
        entry.weight,
        ...CIRCUMFERENCE_KEYS.map((key) => entry[key]),
        entry.bodyFatReported,
        entry.bodyFatSource,
      ]),
  );
}
