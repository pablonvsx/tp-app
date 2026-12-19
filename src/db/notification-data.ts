import type { Queryable } from './database-types';
import { listChecksForDate } from './repositories/habit-check-repository';
import { listHabits } from './repositories/habit-repository';
import { listMealsForDate } from './repositories/meal-repository';
import { listNotifications } from './repositories/notification-repository';
import { getPlanInEffect } from './repositories/plan-repository';
import { listWater } from './repositories/water-repository';
import { listWorkoutLogs } from './repositories/workout-repository';
import { itemsNutrition } from '@/domain/nutrition';
import type { ScheduleInput } from '@/domain/notifications';
import { habitDay } from '@/domain/recent-phase';
import type { IsoDate, TimeOfDay } from '@/domain/types';
import { waterTotal } from '@/domain/water';

/** Everything needed to build the schedules, as of now. */
export async function loadScheduleInput(
  db: Queryable,
  today: IsoDate,
  now: TimeOfDay,
): Promise<ScheduleInput> {
  const habits = await listHabits(db);
  const habitsToday = habitDay(habits, await listChecksForDate(db, today), today);
  const meals = await listMealsForDate(db, today);

  return {
    today,
    now,
    settings: await listNotifications(db),
    habits,
    day: {
      plan: await getPlanInEffect(db, today),
      eaten: itemsNutrition(meals.flatMap((meal) => meal.items)),
      waterMl: waterTotal(await listWater(db, today)),
      habitsDone: habitsToday.done,
      habitsTotal: habitsToday.total,
      workouts: (await listWorkoutLogs(db, { from: today, to: today })).length,
    },
  };
}
