import { saveFood } from '@/db/repositories/food-repository';
import {
  deleteSavedMeal,
  getSavedMeal,
  listSavedMeals,
  saveSavedMeal,
} from '@/db/repositories/saved-meal-repository';

import { foodValues } from '../../support/diet-factory';
import { createMigratedContext } from '../../support/test-database';

async function setup() {
  const { db, ctx } = await createMigratedContext();
  const oats = await saveFood(ctx, foodValues('Oats'));
  const milk = await saveFood(ctx, foodValues('Milk', { unit: 'ml' }));
  const banana = await saveFood(ctx, foodValues('Banana'));
  return { db, ctx, oats, milk, banana };
}

describe('saved meal repository', () => {
  it('saves a meal with items and reads it back', async () => {
    const { db, ctx, oats, milk } = await setup();

    const id = await saveSavedMeal(ctx, {
      name: '  Usual breakfast ',
      items: [
        { foodId: oats, quantity: 40 },
        { foodId: milk, quantity: 200 },
      ],
    });

    expect(await getSavedMeal(db, id)).toEqual({
      id,
      name: 'Usual breakfast',
      items: [
        { foodId: oats, quantity: 40 },
        { foodId: milk, quantity: 200 },
      ],
    });
  });

  it('lists saved meals by name, each with its own items', async () => {
    const { db, ctx, oats, banana } = await setup();
    await saveSavedMeal(ctx, { name: 'Snack', items: [{ foodId: banana, quantity: 100 }] });
    await saveSavedMeal(ctx, { name: 'Breakfast', items: [{ foodId: oats, quantity: 40 }] });

    const meals = await listSavedMeals(db);

    expect(meals.map((meal) => meal.name)).toEqual(['Breakfast', 'Snack']);
    expect(meals.map((meal) => meal.items.map((item) => item.foodId))).toEqual([[oats], [banana]]);
  });

  it('on edit, updates quantities, adds and drops items', async () => {
    const { db, ctx, oats, milk, banana } = await setup();
    const id = await saveSavedMeal(ctx, {
      name: 'Breakfast',
      items: [
        { foodId: oats, quantity: 40 },
        { foodId: milk, quantity: 200 },
      ],
    });

    await saveSavedMeal(
      ctx,
      {
        name: 'Big breakfast',
        items: [
          { foodId: oats, quantity: 60 },
          { foodId: banana, quantity: 100 },
        ],
      },
      id,
    );

    expect(await getSavedMeal(db, id)).toEqual({
      id,
      name: 'Big breakfast',
      items: [
        { foodId: oats, quantity: 60 },
        { foodId: banana, quantity: 100 },
      ],
    });
  });

  it('soft deletes the meal and its items', async () => {
    const { db, ctx, oats } = await setup();
    const id = await saveSavedMeal(ctx, { name: 'Breakfast', items: [{ foodId: oats, quantity: 40 }] });

    await deleteSavedMeal(ctx, id);

    expect(await getSavedMeal(db, id)).toBeNull();
    expect(await listSavedMeals(db)).toEqual([]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM saved_meal_item WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
  });
});
