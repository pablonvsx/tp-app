import {
  countAffectedMeals,
  createFood,
  createRecipe,
  updateFood,
  updateRecipe,
} from '@/db/repositories/food-edit';
import { getFood } from '@/db/repositories/food-repository';
import { getMeal, saveMeal } from '@/db/repositories/meal-repository';
import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { itemsNutrition } from '@/domain/nutrition';

import { foodValues, mealValues, recipeValues } from '../../support/diet-factory';
import { createMigratedContext } from '../../support/test-database';

const LUNCH = DEFAULT_MEAL_TYPE_IDS.lunch;

/** Rice (100 g = 130 kcal) in a recipe and in two meals, one of them through the recipe. */
async function setup() {
  const { db, ctx } = await createMigratedContext();
  const rice = await createFood(ctx, foodValues('Rice', { kcal: 130 }));
  const pudding = await createRecipe(
    ctx,
    recipeValues('Rice pudding', [{ foodId: rice, quantity: 100 }], { yieldQuantity: 200 }),
  );
  const plain = await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 200 }]));
  const dessert = await saveMeal(
    ctx,
    mealValues(LUNCH, [{ foodId: pudding, quantity: 100 }], { date: '2026-12-15' }),
  );
  return { db, ctx, rice, pudding, plain, dessert };
}

describe('updateFood', () => {
  it('only from now on: the food and its recipes change, logged meals keep their copy', async () => {
    const { db, ctx, rice, pudding, plain, dessert } = await setup();

    await updateFood(ctx, rice, foodValues('Rice', { kcal: 150 }), 'from-now-on');

    expect((await getFood(db, rice))!.kcal).toBe(150);
    expect((await getFood(db, pudding))!.kcal).toBeCloseTo(75); // 150 kcal of rice in 200 g, per 100 g
    expect(itemsNutrition((await getMeal(db, plain))!.items).kcal).toBeCloseTo(260);
    expect(itemsNutrition((await getMeal(db, dessert))!.items).kcal).toBeCloseTo(65);
  });

  it('also to past entries: meals with the food and with its recipes are recalculated', async () => {
    const { db, ctx, rice, plain, dessert } = await setup();

    await updateFood(ctx, rice, foodValues('Rice', { kcal: 150 }), 'past-too');

    expect(itemsNutrition((await getMeal(db, plain))!.items).kcal).toBeCloseTo(300);
    expect(itemsNutrition((await getMeal(db, dessert))!.items).kcal).toBeCloseTo(75);
  });

  it('keeps the quantity logged when the base quantity changes', async () => {
    const { db, ctx, rice, plain } = await setup();

    await updateFood(ctx, rice, foodValues('Rice', { baseQuantity: 50, kcal: 70 }), 'past-too');

    const item = (await getMeal(db, plain))!.items[0];
    expect(item).toMatchObject({ quantity: 200, baseQuantity: 50, kcal: 70 });
    expect(itemsNutrition([item]).kcal).toBeCloseTo(280);
  });

  it('ignores meals that were deleted', async () => {
    const { db, ctx, rice, plain } = await setup();
    db.raw.prepare("UPDATE meal SET deleted_at = '2026-12-16T00:00:00.000Z' WHERE id = ?").run(plain);

    await updateFood(ctx, rice, foodValues('Rice', { kcal: 150 }), 'past-too');

    const row = db.raw.prepare('SELECT kcal FROM meal_item WHERE meal_id = ?').get(plain) as { kcal: number };
    expect(row.kcal).toBe(130);
  });

  it('rolls back everything when a step fails', async () => {
    const { db, ctx, rice, pudding } = await setup();
    // Breaks the recipe recalculation, which runs after the food was already updated.
    db.raw.prepare('UPDATE food SET yield = 0 WHERE id = ?').run(pudding);

    await expect(
      updateFood(ctx, rice, foodValues('Rice', { kcal: 999 }), 'past-too'),
    ).rejects.toThrow('positive yield');

    expect((await getFood(db, rice))!.kcal).toBe(130);
  });
});

describe('updateRecipe', () => {
  it('recalculates the recipe and, on request, its past entries', async () => {
    const { db, ctx, rice, pudding, dessert } = await setup();

    await updateRecipe(
      ctx,
      pudding,
      recipeValues('Rice pudding', [{ foodId: rice, quantity: 200 }], { yieldQuantity: 200 }),
      'past-too',
    );

    // 200 g of rice (260 kcal) in 200 g of pudding: 130 kcal per 100 g, up from 65.
    expect((await getFood(db, pudding))!.kcal).toBeCloseTo(130);
    expect(itemsNutrition((await getMeal(db, dessert))!.items).kcal).toBeCloseTo(130);
  });
});

describe('countAffectedMeals', () => {
  it('counts meals with the food and with recipes that use it, once each', async () => {
    const { db, ctx, rice } = await setup();
    await saveMeal(
      ctx,
      mealValues(LUNCH, [
        { foodId: rice, quantity: 50 },
      ], { date: '2026-12-14' }),
    );

    expect(await countAffectedMeals(db, rice)).toBe(3);
  });

  it('is zero for a food that was never logged', async () => {
    const { db, ctx } = await createMigratedContext();
    const salt = await createFood(ctx, foodValues('Salt'));

    expect(await countAffectedMeals(db, salt)).toBe(0);
  });
});
