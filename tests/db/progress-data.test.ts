import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { saveFood } from '@/db/repositories/food-repository';
import { saveMeal } from '@/db/repositories/meal-repository';
import { saveStretchLog, saveStretchRoutine } from '@/db/repositories/stretch-repository';
import { addWater } from '@/db/repositories/water-repository';
import { loadProgress } from '@/db/progress-data';

import { foodValues, mealValues } from '../support/diet-factory';
import { createMigratedContext } from '../support/test-database';

describe('loadProgress', () => {
  it('works on an empty database', async () => {
    const { db } = await createMigratedContext();

    const data = await loadProgress(db, '2026-12-18');

    expect(data.meals).toEqual([]);
    expect(data.body.profile).toBeNull();
    expect(data.marginKcal).toBe(100);
    expect(data.firstDate).toBeNull();
  });

  it('reads the history up to today and finds its first day', async () => {
    const { db, ctx } = await createMigratedContext();
    const rice = await saveFood(ctx, foodValues('Rice'));
    const lunch = (date: string) =>
      saveMeal(ctx, mealValues(DEFAULT_MEAL_TYPE_IDS.lunch, [{ foodId: rice, quantity: 100 }], { date }));
    await lunch('2026-12-10');
    await lunch('2026-12-19');
    await addWater(ctx, { date: '2026-11-02', time: '08:00', ml: 250 });
    const routine = await saveStretchRoutine(ctx, { name: 'Morning', note: null });
    await saveStretchLog(ctx, routine, { date: '2026-10-30', durationMin: 10, note: null });

    const data = await loadProgress(db, '2026-12-18');

    expect(data.meals.map((meal) => meal.date)).toEqual(['2026-12-10']);
    expect(data.water).toHaveLength(1);
    expect(data.stretchLogs).toHaveLength(1);
    expect(data.firstDate).toBe('2026-10-30');
  });
});
