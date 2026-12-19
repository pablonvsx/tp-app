import { buildCsv } from '@/db/csv-data';
import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { saveFood } from '@/db/repositories/food-repository';
import { saveMeal } from '@/db/repositories/meal-repository';
import { saveStretchLog, saveStretchRoutine } from '@/db/repositories/stretch-repository';
import { addWater, deleteWater } from '@/db/repositories/water-repository';

import { foodValues, mealValues } from '../support/diet-factory';
import { createMigratedContext } from '../support/test-database';

const lines = (csv: string) => csv.split('\r\n').slice(0, -1);

describe('buildCsv', () => {
  it('gives only the header for an area with nothing', async () => {
    const { db } = await createMigratedContext();

    for (const area of ['diet', 'water', 'workouts', 'stretching', 'habits', 'body'] as const) {
      expect(lines(await buildCsv(db, area))).toHaveLength(1);
    }
  });

  it('exports the whole history without deleted records', async () => {
    const { db, ctx } = await createMigratedContext();
    const rice = await saveFood(ctx, foodValues('Rice'));
    await saveMeal(
      ctx,
      mealValues(DEFAULT_MEAL_TYPE_IDS.lunch, [{ foodId: rice, quantity: 100 }], { date: '2025-01-05' }),
    );
    await addWater(ctx, { date: '2026-12-16', time: '08:00', ml: 250 });
    const gone = await addWater(ctx, { date: '2026-12-16', time: '09:00', ml: 500 });
    await deleteWater(ctx, gone);

    expect(lines(await buildCsv(db, 'diet'))[1]).toContain('2025-01-05,12:30,Lunch,Rice,100,g,200');
    expect(lines(await buildCsv(db, 'water'))).toEqual([expect.any(String), '2026-12-16,08:00,250']);
  });

  it('names the routine of each stretching session, oldest first', async () => {
    const { db, ctx } = await createMigratedContext();
    const routine = await saveStretchRoutine(ctx, { name: 'Morning', note: null });
    await saveStretchLog(ctx, routine, { date: '2026-12-16', durationMin: null, note: 'Quick, short' });
    await saveStretchLog(ctx, routine, { date: '2026-12-10', durationMin: 15, note: null });

    expect(lines(await buildCsv(db, 'stretching'))).toEqual([
      '\uFEFFdate,routine,duration_min,note',
      '2026-12-10,Morning,15,',
      '2026-12-16,Morning,,"Quick, short"',
    ]);
  });
});
