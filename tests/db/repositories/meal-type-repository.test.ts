import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { saveFood } from '@/db/repositories/food-repository';
import { saveMeal } from '@/db/repositories/meal-repository';
import {
  addMealType,
  deleteMealType,
  isOtherMealType,
  listMealTypes,
  moveMealType,
  renameMealType,
} from '@/db/repositories/meal-type-repository';

import { foodValues, mealValues } from '../../support/diet-factory';
import { createMigratedContext } from '../../support/test-database';

const names = async (db: Parameters<typeof listMealTypes>[0]) =>
  (await listMealTypes(db)).map((type) => type.name);

describe('meal type repository', () => {
  it('starts with the six default types in order', async () => {
    const { db } = await createMigratedContext();

    expect(await names(db)).toEqual(['Breakfast', 'Lunch', 'Snack', 'Dinner', 'Supper', 'Other']);
  });

  it('adds a type at the end and renames one', async () => {
    const { db, ctx } = await createMigratedContext();

    const id = await addMealType(ctx, '  Pre-workout ');
    await renameMealType(ctx, DEFAULT_MEAL_TYPE_IDS.supper, 'Late snack');

    const types = await listMealTypes(db);
    expect(types.at(-1)).toMatchObject({ id, name: 'Pre-workout' });
    expect(types.map((type) => type.name)).toContain('Late snack');
    expect(new Set(types.map((type) => type.sortOrder)).size).toBe(types.length);
  });

  it('moves a type up or down and stops at the ends', async () => {
    const { db, ctx } = await createMigratedContext();

    await moveMealType(ctx, DEFAULT_MEAL_TYPE_IDS.lunch, 'up');
    expect((await names(db)).slice(0, 3)).toEqual(['Lunch', 'Breakfast', 'Snack']);

    await moveMealType(ctx, DEFAULT_MEAL_TYPE_IDS.lunch, 'up');
    expect((await names(db)).slice(0, 2)).toEqual(['Lunch', 'Breakfast']);

    await moveMealType(ctx, DEFAULT_MEAL_TYPE_IDS.breakfast, 'down');
    expect((await names(db)).slice(0, 3)).toEqual(['Lunch', 'Snack', 'Breakfast']);

    await moveMealType(ctx, DEFAULT_MEAL_TYPE_IDS.other, 'down');
    expect((await names(db)).at(-1)).toBe('Other');
  });

  it('deletes an unused type with a soft delete', async () => {
    const { db, ctx } = await createMigratedContext();

    expect(await deleteMealType(ctx, DEFAULT_MEAL_TYPE_IDS.supper)).toBe('deleted');

    expect(await names(db)).not.toContain('Supper');
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM meal_type WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
  });

  it('refuses to delete a type used by a meal or a plan item, and "Other"', async () => {
    const { db, ctx } = await createMigratedContext();
    const rice = await saveFood(ctx, foodValues('Rice'));
    await saveMeal(ctx, mealValues(DEFAULT_MEAL_TYPE_IDS.lunch, [{ foodId: rice, quantity: 100 }]));
    db.raw
      .prepare(
        "INSERT INTO plan (id, updated_at, effective_from, kcal, protein, carbohydrate, fat, water_ml) VALUES ('p', 'x', '2026-12-01', 2000, 100, 200, 60, 2000)",
      )
      .run();
    db.raw
      .prepare(
        "INSERT INTO plan_item (id, updated_at, plan_id, meal_type_id, food_id, quantity) VALUES ('pi', 'x', 'p', ?, ?, 100)",
      )
      .run(DEFAULT_MEAL_TYPE_IDS.dinner, rice);

    expect(await deleteMealType(ctx, DEFAULT_MEAL_TYPE_IDS.lunch)).toBe('in-use');
    expect(await deleteMealType(ctx, DEFAULT_MEAL_TYPE_IDS.dinner)).toBe('in-use');
    expect(await deleteMealType(ctx, DEFAULT_MEAL_TYPE_IDS.other)).toBe('protected');
    expect(await names(db)).toHaveLength(6);
  });

  it('knows which type is "Other"', () => {
    expect(isOtherMealType(DEFAULT_MEAL_TYPE_IDS.other)).toBe(true);
    expect(isOtherMealType(DEFAULT_MEAL_TYPE_IDS.lunch)).toBe(false);
  });
});
