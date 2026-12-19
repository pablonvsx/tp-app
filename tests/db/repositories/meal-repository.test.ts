import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { saveFood, getFood } from '@/db/repositories/food-repository';
import {
  countMealsWithFoods,
  deleteMeal,
  getMeal,
  listMealsForDate,
  previousMealOfType,
  recentFoodIds,
  saveMeal,
} from '@/db/repositories/meal-repository';
import { itemsNutrition } from '@/domain/nutrition';

import { foodValues, mealValues } from '../../support/diet-factory';
import { createMigratedContext } from '../../support/test-database';

const { breakfast: BREAKFAST, lunch: LUNCH } = DEFAULT_MEAL_TYPE_IDS;

async function setup() {
  const { db, ctx } = await createMigratedContext();
  const rice = await saveFood(ctx, foodValues('Rice', { kcal: 130, protein: 2.5 }));
  const beans = await saveFood(ctx, foodValues('Beans', { kcal: 90, protein: 6, fiber: 5 }));
  const egg = await saveFood(ctx, foodValues('Egg', { kcal: 150, protein: 13 }));
  return { db, ctx, rice, beans, egg };
}

describe('saveMeal and getMeal', () => {
  it('saves a meal with items that copy the foods nutrition', async () => {
    const { db, ctx, rice, beans } = await setup();

    const id = await saveMeal(
      ctx,
      mealValues(LUNCH, [
        { foodId: rice, quantity: 150 },
        { foodId: beans, quantity: 100 },
      ], { note: 'Home made', quality: 'good' }),
    );

    const meal = (await getMeal(db, id))!;
    expect(meal).toMatchObject({
      id,
      mealTypeId: LUNCH,
      date: '2026-12-16',
      time: '12:30',
      note: 'Home made',
      quality: 'good',
    });
    expect(meal.items.map((item) => [item.foodId, item.quantity, item.baseQuantity, item.kcal])).toEqual([
      [rice, 150, 100, 130],
      [beans, 100, 100, 90],
    ]);
    expect(meal.items[1].fiber).toBe(5);
    expect(itemsNutrition(meal.items).kcal).toBeCloseTo(285);
  });

  it('keeps the copy of an item when the food changes later', async () => {
    const { db, ctx, rice } = await setup();
    const id = await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 100 }]));

    await saveFood(ctx, foodValues('Rice', { kcal: 999 }), rice);

    expect((await getMeal(db, id))!.items[0].kcal).toBe(130);
    expect((await getFood(db, rice))!.kcal).toBe(999);
  });

  it('on edit, keeps the copy of items that stay and copies the food for new ones', async () => {
    const { db, ctx, rice, beans } = await setup();
    const id = await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 100 }]));
    await saveFood(ctx, foodValues('Rice', { kcal: 999 }), rice);
    await saveFood(ctx, foodValues('Beans', { kcal: 111 }), beans);

    await saveMeal(
      ctx,
      mealValues(LUNCH, [
        { foodId: rice, quantity: 300 },
        { foodId: beans, quantity: 50 },
      ]),
      id,
    );

    const items = (await getMeal(db, id))!.items;
    expect(items.map((item) => [item.foodId, item.quantity, item.kcal])).toEqual([
      [rice, 300, 130],
      [beans, 50, 111],
    ]);
  });

  it('on edit, removes dropped items with a soft delete and changes the meal fields', async () => {
    const { db, ctx, rice, beans } = await setup();
    const id = await saveMeal(
      ctx,
      mealValues(LUNCH, [
        { foodId: rice, quantity: 100 },
        { foodId: beans, quantity: 100 },
      ]),
    );

    await saveMeal(
      ctx,
      mealValues(BREAKFAST, [{ foodId: beans, quantity: 100 }], { time: '08:00', quality: 'bad' }),
      id,
    );

    const meal = (await getMeal(db, id))!;
    expect(meal).toMatchObject({ mealTypeId: BREAKFAST, time: '08:00', quality: 'bad' });
    expect(meal.items.map((item) => item.foodId)).toEqual([beans]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM meal_item WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
  });

  it('rolls back the whole meal when an item cannot be saved', async () => {
    const { db, ctx, rice } = await setup();

    await expect(
      saveMeal(
        ctx,
        mealValues(LUNCH, [
          { foodId: rice, quantity: 100 },
          { foodId: 'missing', quantity: 100 },
        ]),
      ),
    ).rejects.toThrow('Food not found');

    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM meal').get()).toEqual({ n: 0 });
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM meal_item').get()).toEqual({ n: 0 });
  });
});

describe('listMealsForDate and deleteMeal', () => {
  it('lists the meals of a day by time, with items, and not other days', async () => {
    const { db, ctx, rice } = await setup();
    await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 100 }], { time: '12:30' }));
    await saveMeal(ctx, mealValues(BREAKFAST, [{ foodId: rice, quantity: 50 }], { time: '08:00' }));
    await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 70 }], { date: '2026-12-15' }));

    const meals = await listMealsForDate(db, '2026-12-16');

    expect(meals.map((meal) => meal.time)).toEqual(['08:00', '12:30']);
    expect(meals.map((meal) => meal.items.length)).toEqual([1, 1]);
    expect(await listMealsForDate(db, '2026-12-01')).toEqual([]);
  });

  it('soft deletes the meal and its items', async () => {
    const { db, ctx, rice } = await setup();
    const id = await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 100 }]));

    await deleteMeal(ctx, id);

    expect(await getMeal(db, id)).toBeNull();
    expect(await listMealsForDate(db, '2026-12-16')).toEqual([]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM meal WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM meal_item WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
  });
});

describe('previousMealOfType', () => {
  it('finds the latest meal of the type before the given moment', async () => {
    const { db, ctx, rice, beans } = await setup();
    await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 100 }], { date: '2026-12-14' }));
    const wanted = await saveMeal(
      ctx,
      mealValues(LUNCH, [{ foodId: beans, quantity: 80 }], { date: '2026-12-15' }),
    );
    await saveMeal(ctx, mealValues(BREAKFAST, [{ foodId: rice, quantity: 100 }], { date: '2026-12-15' }));

    const previous = await previousMealOfType(db, LUNCH, { date: '2026-12-16', time: '12:30' });

    expect(previous?.id).toBe(wanted);
    expect(previous?.items.map((item) => item.quantity)).toEqual([80]);
  });

  it('looks earlier on the same day by time, and is null when there is none', async () => {
    const { db, ctx, rice } = await setup();
    await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 100 }], { time: '13:00' }));

    expect(await previousMealOfType(db, LUNCH, { date: '2026-12-16', time: '12:30' })).toBeNull();
    expect((await previousMealOfType(db, LUNCH, { date: '2026-12-16', time: '14:00' }))?.time).toBe('13:00');
  });
});

describe('recentFoodIds', () => {
  it('lists each food once, the most recently logged first, ignoring deleted meals', async () => {
    const { db, ctx, rice, beans, egg } = await setup();
    await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 100 }], { date: '2026-12-14' }));
    await saveMeal(ctx, mealValues(LUNCH, [{ foodId: beans, quantity: 100 }], { date: '2026-12-15' }));
    await saveMeal(ctx, mealValues(BREAKFAST, [{ foodId: rice, quantity: 100 }], { date: '2026-12-16', time: '08:00' }));
    const gone = await saveMeal(ctx, mealValues(LUNCH, [{ foodId: egg, quantity: 100 }], { date: '2026-12-16' }));
    await deleteMeal(ctx, gone);

    expect(await recentFoodIds(db)).toEqual([rice, beans]);
    expect(await recentFoodIds(db, 1)).toEqual([rice]);
  });
});

describe('countMealsWithFoods', () => {
  it('counts each meal once, even with several of the foods', async () => {
    const { db, ctx, rice, beans, egg } = await setup();
    await saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: 1 }, { foodId: beans, quantity: 1 }]));
    await saveMeal(ctx, mealValues(BREAKFAST, [{ foodId: rice, quantity: 1 }]));

    expect(await countMealsWithFoods(db, [rice, beans])).toBe(2);
    expect(await countMealsWithFoods(db, [egg])).toBe(0);
    expect(await countMealsWithFoods(db, [])).toBe(0);
  });
});
