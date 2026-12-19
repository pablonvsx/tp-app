import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { saveFood } from '@/db/repositories/food-repository';
import { getPlanInEffect, listPlanItems, listPlans, savePlan } from '@/db/repositories/plan-repository';
import type { PlanValues } from '@/domain/validation-diet';

import { foodValues } from '../../support/diet-factory';
import { createMigratedContext } from '../../support/test-database';

const targets = (overrides: Partial<PlanValues> = {}): PlanValues => ({
  kcal: 2200,
  protein: 150,
  carbohydrate: 240,
  fat: 70,
  waterMl: 2500,
  ...overrides,
});

describe('plan repository', () => {
  it('has no plan at first', async () => {
    const { db } = await createMigratedContext();

    expect(await listPlans(db)).toEqual([]);
    expect(await getPlanInEffect(db, '2026-12-16')).toBeNull();
  });

  it('saves a plan with its reference items', async () => {
    const { db, ctx } = await createMigratedContext();
    const oats = await saveFood(ctx, foodValues('Oats'));
    const milk = await saveFood(ctx, foodValues('Milk', { unit: 'ml' }));

    const id = await savePlan(
      ctx,
      targets(),
      [
        { mealTypeId: DEFAULT_MEAL_TYPE_IDS.breakfast, foodId: oats, quantity: 40 },
        { mealTypeId: DEFAULT_MEAL_TYPE_IDS.breakfast, foodId: milk, quantity: 200 },
      ],
      '2026-12-13',
    );

    expect(await listPlans(db)).toEqual([
      { id, effectiveFrom: '2026-12-13', kcal: 2200, protein: 150, carbohydrate: 240, fat: 70, waterMl: 2500 },
    ]);
    expect((await listPlanItems(db, id)).map((item) => [item.mealTypeId, item.foodId, item.quantity])).toEqual([
      [DEFAULT_MEAL_TYPE_IDS.breakfast, oats, 40],
      [DEFAULT_MEAL_TYPE_IDS.breakfast, milk, 200],
    ]);
  });

  it('keeps the plan that was in effect on past days', async () => {
    const { db, ctx } = await createMigratedContext();
    const first = await savePlan(ctx, targets({ kcal: 2200 }), [], '2026-12-01');
    const second = await savePlan(ctx, targets({ kcal: 1900 }), [], '2026-12-13');

    expect((await getPlanInEffect(db, '2026-11-30'))).toBeNull();
    expect((await getPlanInEffect(db, '2026-12-12'))?.id).toBe(first);
    expect((await getPlanInEffect(db, '2026-12-13'))?.id).toBe(second);
    expect((await getPlanInEffect(db, '2027-02-01'))?.kcal).toBe(1900);
    expect((await listPlans(db)).map((plan) => plan.id)).toEqual([second, first]);
  });

  it('replaces the plan of the same start date, with its items', async () => {
    const { db, ctx } = await createMigratedContext();
    const oats = await saveFood(ctx, foodValues('Oats'));
    const rice = await saveFood(ctx, foodValues('Rice'));
    const id = await savePlan(
      ctx,
      targets(),
      [{ mealTypeId: DEFAULT_MEAL_TYPE_IDS.breakfast, foodId: oats, quantity: 40 }],
      '2026-12-13',
    );

    const again = await savePlan(
      ctx,
      targets({ kcal: 2000, waterMl: 3000 }),
      [{ mealTypeId: DEFAULT_MEAL_TYPE_IDS.lunch, foodId: rice, quantity: 150 }],
      '2026-12-13',
    );

    expect(again).toBe(id);
    expect(await listPlans(db)).toHaveLength(1);
    expect((await listPlans(db))[0]).toMatchObject({ kcal: 2000, waterMl: 3000 });
    expect((await listPlanItems(db, id)).map((item) => item.foodId)).toEqual([rice]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM plan_item WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
  });

  it('rolls back when an item is invalid', async () => {
    const { db, ctx } = await createMigratedContext();

    await expect(
      savePlan(
        ctx,
        targets(),
        [{ mealTypeId: DEFAULT_MEAL_TYPE_IDS.lunch, foodId: 'missing', quantity: 100 }],
        '2026-12-13',
      ),
    ).rejects.toThrow();

    expect(await listPlans(db)).toEqual([]);
  });
});
