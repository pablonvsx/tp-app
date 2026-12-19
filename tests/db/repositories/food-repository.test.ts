import {
  getFood,
  getFoodsByIds,
  listFoods,
  listRecipeIdsUsing,
  listRecipeIngredients,
  saveFood,
  saveRecipe,
  setArchived,
  setFavorite,
} from '@/db/repositories/food-repository';

import { foodValues, recipeValues } from '../../support/diet-factory';
import { createMigratedContext } from '../../support/test-database';

describe('food repository', () => {
  it('saves and reads back a food, including the optional fiber', async () => {
    const { db, ctx } = await createMigratedContext();

    const id = await saveFood(
      ctx,
      foodValues('Cooked rice', { kcal: 130, protein: 2.5, carbohydrate: 28, fat: 0.3, fiber: 0.4 }),
    );

    expect(await getFood(db, id)).toEqual({
      id,
      type: 'food',
      name: 'Cooked rice',
      unit: 'g',
      baseQuantity: 100,
      kcal: 130,
      protein: 2.5,
      carbohydrate: 28,
      fat: 0.3,
      fiber: 0.4,
      yieldQuantity: null,
      favorite: false,
      archived: false,
    });
  });

  it('updates a food in place', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await saveFood(ctx, foodValues('Milk', { unit: 'ml', kcal: 60 }));
    ctx.clock.value = '2026-12-17T08:00:00.000Z';

    await saveFood(ctx, foodValues('Whole milk', { unit: 'ml', kcal: 62, favorite: true }), id);

    expect(await getFood(db, id)).toMatchObject({ name: 'Whole milk', kcal: 62, favorite: true });
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM food').get()).toEqual({ n: 1 });
    expect(db.raw.prepare('SELECT updated_at FROM food').get()).toEqual({
      updated_at: '2026-12-17T08:00:00.000Z',
    });
  });

  it('lists foods by name, ignoring case, and keeps archived ones in the list', async () => {
    const { db, ctx } = await createMigratedContext();
    await saveFood(ctx, foodValues('beans'));
    const oats = await saveFood(ctx, foodValues('Oats'));
    await saveFood(ctx, foodValues('Apple'));
    await setArchived(ctx, oats, true);

    const foods = await listFoods(db);

    expect(foods.map((food) => food.name)).toEqual(['Apple', 'beans', 'Oats']);
    expect(foods[2].archived).toBe(true);
  });

  it('toggles favorite and archived', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await saveFood(ctx, foodValues('Cheese'));

    await setFavorite(ctx, id, true);
    await setArchived(ctx, id, true);
    expect(await getFood(db, id)).toMatchObject({ favorite: true, archived: true });

    await setFavorite(ctx, id, false);
    await setArchived(ctx, id, false);
    expect(await getFood(db, id)).toMatchObject({ favorite: false, archived: false });
  });

  it('gets several foods by id and none for an empty list', async () => {
    const { db, ctx } = await createMigratedContext();
    const a = await saveFood(ctx, foodValues('A'));
    const b = await saveFood(ctx, foodValues('B'));
    await saveFood(ctx, foodValues('C'));

    const found = await getFoodsByIds(db, [a, b, 'missing']);

    expect([...found.keys()].sort()).toEqual([a, b].sort());
    expect((await getFoodsByIds(db, [])).size).toBe(0);
  });
});

describe('recipes', () => {
  async function setup() {
    const { db, ctx } = await createMigratedContext();
    const flour = await saveFood(ctx, foodValues('Flour', { kcal: 360, protein: 10, carbohydrate: 76, fat: 1, fiber: 3 }));
    const egg = await saveFood(ctx, foodValues('Egg', { kcal: 150, protein: 13, carbohydrate: 1, fat: 10 }));
    return { db, ctx, flour, egg };
  }

  it('calculates the nutrition for the base quantity and keeps the ingredients', async () => {
    const { db, ctx, flour, egg } = await setup();

    const id = await saveRecipe(
      ctx,
      recipeValues(
        'Cake',
        [
          { foodId: flour, quantity: 200 },
          { foodId: egg, quantity: 100 },
        ],
        { yieldQuantity: 250 },
      ),
    );

    const recipe = await getFood(db, id);
    expect(recipe).toMatchObject({ type: 'recipe', name: 'Cake', yieldQuantity: 250, baseQuantity: 100 });
    expect(recipe!.kcal).toBeCloseTo(348);
    expect(recipe!.protein).toBeCloseTo(13.2);
    expect(recipe!.fiber).toBeCloseTo(2.4);
    expect((await listRecipeIngredients(db, id)).map((i) => [i.ingredientId, i.quantity])).toEqual([
      [flour, 200],
      [egg, 100],
    ]);
  });

  it('updates quantities, adds and removes ingredients without duplicating rows', async () => {
    const { db, ctx, flour, egg } = await setup();
    const id = await saveRecipe(
      ctx,
      recipeValues('Cake', [
        { foodId: flour, quantity: 200 },
        { foodId: egg, quantity: 100 },
      ]),
    );
    const sugar = await saveFood(ctx, foodValues('Sugar', { kcal: 400, carbohydrate: 100, protein: 0, fat: 0 }));
    const before = await listRecipeIngredients(db, id);

    await saveRecipe(
      ctx,
      recipeValues('Cake', [
        { foodId: flour, quantity: 250 },
        { foodId: sugar, quantity: 50 },
      ]),
      id,
    );

    const after = await listRecipeIngredients(db, id);
    expect(after.map((i) => [i.ingredientId, i.quantity])).toEqual([
      [flour, 250],
      [sugar, 50],
    ]);
    expect(after[0].id).toBe(before[0].id);
    expect(
      db.raw.prepare('SELECT COUNT(*) AS n FROM recipe_ingredient WHERE deleted_at IS NOT NULL').get(),
    ).toEqual({ n: 1 });
  });

  it('refuses a recipe as an ingredient and an ingredient that does not exist', async () => {
    const { ctx, flour } = await setup();
    const cake = await saveRecipe(ctx, recipeValues('Cake', [{ foodId: flour, quantity: 100 }]));

    await expect(
      saveRecipe(ctx, recipeValues('Cake of cake', [{ foodId: cake, quantity: 100 }])),
    ).rejects.toThrow('A recipe cannot be an ingredient');
    await expect(
      saveRecipe(ctx, recipeValues('Ghost', [{ foodId: 'missing', quantity: 100 }])),
    ).rejects.toThrow('Ingredient not found');
  });

  it('lists the recipes that use a food', async () => {
    const { db, ctx, flour, egg } = await setup();
    const cake = await saveRecipe(ctx, recipeValues('Cake', [{ foodId: flour, quantity: 100 }]));
    const omelette = await saveRecipe(ctx, recipeValues('Omelette', [{ foodId: egg, quantity: 100 }]));

    expect(await listRecipeIdsUsing(db, flour)).toEqual([cake]);
    expect(await listRecipeIdsUsing(db, egg)).toEqual([omelette]);
  });
});
