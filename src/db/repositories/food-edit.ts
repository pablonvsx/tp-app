import type { DbContext, Queryable } from '../database-types';
import { inTransaction } from '../transaction';
import { restampItem } from '@/domain/restamp';
import type { FoodValues, RecipeValues } from '@/domain/validation-diet';
import {
  getFood,
  listRecipeIdsUsing,
  recalculateRecipe,
  saveFood,
  saveRecipe,
} from './food-repository';
import { countMealsWithFoods, listItemsOfFood, updateItemNutrition } from './meal-repository';

/*
 * Creating and editing foods and recipes as one all-or-nothing operation each.
 * Editing asks whether the change applies only from now on (meals already logged keep the
 * values they copied) or also to past entries (those copies are taken again).
 */

export type EditScope = 'from-now-on' | 'past-too';

export async function createFood(ctx: DbContext, values: FoodValues): Promise<string> {
  return saveFood(ctx, values);
}

export async function createRecipe(ctx: DbContext, values: RecipeValues): Promise<string> {
  return inTransaction(ctx.db, () => saveRecipe(ctx, values));
}

/** Recipes that use the food always take its new values; `scope` is about logged meals. */
export async function updateFood(
  ctx: DbContext,
  id: string,
  values: FoodValues,
  scope: EditScope,
): Promise<void> {
  await inTransaction(ctx.db, async () => {
    await saveFood(ctx, values, id);
    const recipeIds = await listRecipeIdsUsing(ctx.db, id);
    for (const recipeId of recipeIds) await recalculateRecipe(ctx, recipeId);
    if (scope === 'past-too') await restampPastEntries(ctx, [id, ...recipeIds]);
  });
}

export async function updateRecipe(
  ctx: DbContext,
  id: string,
  values: RecipeValues,
  scope: EditScope,
): Promise<void> {
  await inTransaction(ctx.db, async () => {
    await saveRecipe(ctx, values, id);
    if (scope === 'past-too') await restampPastEntries(ctx, [id]);
  });
}

/**
 * How many logged meals an edit of this food can change: the ones with the food itself and
 * the ones with a recipe that uses it. Zero means the question does not need to be asked.
 */
export async function countAffectedMeals(db: Queryable, foodId: string): Promise<number> {
  const recipeIds = await listRecipeIdsUsing(db, foodId);
  return countMealsWithFoods(db, [foodId, ...recipeIds]);
}

async function restampPastEntries(ctx: DbContext, foodIds: readonly string[]): Promise<void> {
  for (const foodId of foodIds) {
    const food = await getFood(ctx.db, foodId);
    if (!food) continue;
    for (const item of await listItemsOfFood(ctx.db, foodId)) {
      await updateItemNutrition(ctx, restampItem(item, food));
    }
  }
}
