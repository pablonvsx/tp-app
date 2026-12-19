import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { loadScheduleInput } from '@/db/notification-data';
import { saveFood } from '@/db/repositories/food-repository';
import { saveHabitCategory } from '@/db/repositories/habit-category-repository';
import { setHabitState } from '@/db/repositories/habit-check-repository';
import { createHabit } from '@/db/repositories/habit-repository';
import { saveMeal } from '@/db/repositories/meal-repository';
import { addWater } from '@/db/repositories/water-repository';
import { buildSchedules } from '@/domain/notifications';

import { foodValues, mealValues } from '../support/diet-factory';
import { createMigratedContext } from '../support/test-database';

const TODAY = '2026-12-16';

describe('loadScheduleInput', () => {
  it('reads today as it is now, for the texts of the reminders', async () => {
    const { db, ctx } = await createMigratedContext();
    const rice = await saveFood(ctx, foodValues('Rice', { kcal: 100 }));
    await saveMeal(ctx, mealValues(DEFAULT_MEAL_TYPE_IDS.lunch, [{ foodId: rice, quantity: 300 }]));
    await addWater(ctx, { date: TODAY, time: '09:00', ml: 500 });
    const category = await saveHabitCategory(ctx, { name: 'Health', color: 'categorySky', icon: null });
    const habit = await createHabit(
      ctx,
      {
        name: 'Walk',
        categoryId: category,
        description: null,
        why: 'Energy',
        reminder: { time: '18:00', days: [1] },
      },
      '2026-12-01',
    );
    await setHabitState(ctx, habit, TODAY, 'done');

    const input = await loadScheduleInput(db, TODAY, '10:00');

    expect(input.settings).toEqual([]);
    expect(input.day).toMatchObject({ plan: null, waterMl: 500, habitsDone: 1, habitsTotal: 1, workouts: 0 });
    expect(input.day.eaten.kcal).toBeCloseTo(300);
    const schedules = buildSchedules(input);
    expect(schedules.map((entry) => entry.body)).toEqual(['Walk']);
    expect(JSON.stringify(schedules)).not.toContain('Energy');
  });
});
