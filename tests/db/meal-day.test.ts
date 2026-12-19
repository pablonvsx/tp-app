import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { createMealFormServices } from '@/db/meal-day';
import { saveFood } from '@/db/repositories/food-repository';
import { saveMeal } from '@/db/repositories/meal-repository';
import { savePlan } from '@/db/repositories/plan-repository';

import { foodValues, mealValues } from '../support/diet-factory';
import { createMigratedContext } from '../support/test-database';

const { breakfast: BREAKFAST, lunch: LUNCH } = DEFAULT_MEAL_TYPE_IDS;

describe('createMealFormServices', () => {
  async function setup() {
    const { db, ctx } = await createMigratedContext();
    const rice = await saveFood(ctx, foodValues('Rice', { kcal: 130 }));
    const oats = await saveFood(ctx, foodValues('Oats', { kcal: 380 }));
    return { db, ctx, rice, oats, services: createMealFormServices(db) };
  }

  it('loads the plan in effect that day with its items, and what was eaten', async () => {
    const { ctx, rice, services } = await setup();
    await savePlan(
      ctx,
      { kcal: 2200, protein: 150, carbohydrate: 240, fat: 70, waterMl: 2500 },
      [{ mealTypeId: LUNCH, foodId: rice, quantity: 150 }],
      '2026-12-01',
    );
    await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 200 }]));

    const day = await services.loadDay('2026-12-16');

    expect(day.plan?.kcal).toBe(2200);
    expect(day.planItems.map((item) => item.quantity)).toEqual([150]);
    expect(day.eaten.kcal).toBeCloseTo(260);
  });

  it('leaves out the meal being edited', async () => {
    const { ctx, rice, oats, services } = await setup();
    await saveMeal(ctx, mealValues(BREAKFAST, [{ foodId: oats, quantity: 50 }], { time: '08:00' }));
    const editing = await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 200 }]));

    const day = await services.loadDay('2026-12-16', editing);

    expect(day.eaten.kcal).toBeCloseTo(190);
  });

  it('has no plan and nothing eaten on an empty day', async () => {
    const { services } = await setup();

    const day = await services.loadDay('2026-12-16');

    expect(day.plan).toBeNull();
    expect(day.planItems).toEqual([]);
    expect(day.eaten.kcal).toBe(0);
  });

  it('finds the previous meal of a type', async () => {
    const { ctx, rice, services } = await setup();
    const earlier = await saveMeal(
      ctx,
      mealValues(LUNCH, [{ foodId: rice, quantity: 120 }], { date: '2026-12-15' }),
    );

    const previous = await services.loadPrevious(LUNCH, { date: '2026-12-16', time: '12:30' });

    expect(previous?.id).toBe(earlier);
  });
});
