import type { DbContext, Queryable } from '../database-types';
import { placeholders } from '../sql';
import { canBeIngredient, recipeNutrition } from '@/domain/recipe';
import type { Food, FoodType, FoodUnit, RecipeIngredient } from '@/domain/types';
import type { FoodValues, RecipeValues } from '@/domain/validation-diet';
import { syncQuantityItems } from './item-sync';

/*
 * Foods and recipes. A recipe is a row of food with type 'recipe', its yield and its
 * ingredients. Nothing here opens a transaction: operations that touch several rows are
 * wrapped by food-edit.ts.
 */

interface FoodRow {
  id: string;
  type: FoodType;
  name: string;
  unit: FoodUnit;
  base_quantity: number;
  kcal: number;
  protein: number;
  carbohydrate: number;
  fat: number;
  fiber: number | null;
  yield: number | null;
  favorite: number;
  archived: number;
}

const COLUMNS =
  'id, type, name, unit, base_quantity, kcal, protein, carbohydrate, fat, fiber, yield, favorite, archived';

const toFood = (row: FoodRow): Food => ({
  id: row.id,
  type: row.type,
  name: row.name,
  unit: row.unit,
  baseQuantity: row.base_quantity,
  kcal: row.kcal,
  protein: row.protein,
  carbohydrate: row.carbohydrate,
  fat: row.fat,
  fiber: row.fiber,
  yieldQuantity: row.yield,
  favorite: row.favorite === 1,
  archived: row.archived === 1,
});

/** Every food and recipe, archived ones included, by name. Filtering is done with searchFoods. */
export async function listFoods(db: Queryable): Promise<Food[]> {
  const rows = await db.getAllAsync<FoodRow>(
    `SELECT ${COLUMNS} FROM food WHERE deleted_at IS NULL ORDER BY name COLLATE NOCASE, id`,
  );
  return rows.map(toFood);
}

export async function getFood(db: Queryable, id: string): Promise<Food | null> {
  const row = await db.getFirstAsync<FoodRow>(
    `SELECT ${COLUMNS} FROM food WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  return row ? toFood(row) : null;
}

export async function getFoodsByIds(
  db: Queryable,
  ids: readonly string[],
): Promise<Map<string, Food>> {
  if (ids.length === 0) return new Map();
  const rows = await db.getAllAsync<FoodRow>(
    `SELECT ${COLUMNS} FROM food WHERE id IN (${placeholders(ids.length)}) AND deleted_at IS NULL`,
    [...ids],
  );
  return new Map(rows.map((row) => [row.id, toFood(row)]));
}

/** Creates a food, or updates the one with `id`. Returns the saved id. */
export async function saveFood(ctx: DbContext, values: FoodValues, id?: string): Promise<string> {
  const now = ctx.now();

  if (id !== undefined) {
    await ctx.db.runAsync(
      `UPDATE food SET name = ?, unit = ?, base_quantity = ?, kcal = ?, protein = ?,
         carbohydrate = ?, fat = ?, fiber = ?, favorite = ?, updated_at = ?
       WHERE id = ? AND type = 'food'`,
      [
        values.name,
        values.unit,
        values.baseQuantity,
        values.kcal,
        values.protein,
        values.carbohydrate,
        values.fat,
        values.fiber,
        values.favorite ? 1 : 0,
        now,
        id,
      ],
    );
    return id;
  }

  const newId = ctx.newId();
  await ctx.db.runAsync(
    `INSERT INTO food (id, updated_at, type, name, unit, base_quantity, kcal, protein,
       carbohydrate, fat, fiber, yield, favorite, archived)
     VALUES (?, ?, 'food', ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 0)`,
    [
      newId,
      now,
      values.name,
      values.unit,
      values.baseQuantity,
      values.kcal,
      values.protein,
      values.carbohydrate,
      values.fat,
      values.fiber,
      values.favorite ? 1 : 0,
    ],
  );
  return newId;
}

export async function setFavorite(ctx: DbContext, id: string, favorite: boolean): Promise<void> {
  await ctx.db.runAsync('UPDATE food SET favorite = ?, updated_at = ? WHERE id = ?', [
    favorite ? 1 : 0,
    ctx.now(),
    id,
  ]);
}

/** Archived foods leave the lists and stay in the history. */
export async function setArchived(ctx: DbContext, id: string, archived: boolean): Promise<void> {
  await ctx.db.runAsync('UPDATE food SET archived = ?, updated_at = ? WHERE id = ?', [
    archived ? 1 : 0,
    ctx.now(),
    id,
  ]);
}

// ---- Recipes ----

interface IngredientRow {
  id: string;
  recipe_id: string;
  ingredient_id: string;
  quantity: number;
}

export async function listRecipeIngredients(
  db: Queryable,
  recipeId: string,
): Promise<RecipeIngredient[]> {
  const rows = await db.getAllAsync<IngredientRow>(
    `SELECT id, recipe_id, ingredient_id, quantity FROM recipe_ingredient
     WHERE recipe_id = ? AND deleted_at IS NULL ORDER BY rowid`,
    [recipeId],
  );
  return rows.map((row) => ({
    id: row.id,
    recipeId: row.recipe_id,
    ingredientId: row.ingredient_id,
    quantity: row.quantity,
  }));
}

/** Ids of the recipes that have `foodId` as an ingredient. */
export async function listRecipeIdsUsing(db: Queryable, foodId: string): Promise<string[]> {
  const rows = await db.getAllAsync<{ recipe_id: string }>(
    `SELECT DISTINCT ri.recipe_id FROM recipe_ingredient ri
     JOIN food r ON r.id = ri.recipe_id
     WHERE ri.ingredient_id = ? AND ri.deleted_at IS NULL AND r.deleted_at IS NULL`,
    [foodId],
  );
  return rows.map((row) => row.recipe_id);
}

/** Nutrition of a recipe for its base quantity, from the ingredients' current values. */
async function calculateRecipe(
  db: Queryable,
  ingredients: readonly { foodId: string; quantity: number }[],
  yieldQuantity: number,
  baseQuantity: number,
) {
  const foods = await getFoodsByIds(
    db,
    ingredients.map((item) => item.foodId),
  );
  const amounts = ingredients.map(({ foodId, quantity }) => {
    const food = foods.get(foodId);
    if (!food) throw new Error(`Ingredient not found: ${foodId}`);
    if (!canBeIngredient(food)) throw new Error('A recipe cannot be an ingredient');
    return { food, quantity };
  });

  const nutrition = recipeNutrition(amounts, yieldQuantity, baseQuantity);
  if (!nutrition) throw new Error('A recipe needs a positive yield and base quantity');
  return nutrition;
}

/** Creates a recipe, or updates the one with `id`, with its ingredients. Returns the saved id. */
export async function saveRecipe(
  ctx: DbContext,
  values: RecipeValues,
  id?: string,
): Promise<string> {
  const nutrition = await calculateRecipe(
    ctx.db,
    values.ingredients,
    values.yieldQuantity,
    values.baseQuantity,
  );
  const now = ctx.now();
  let recipeId = id;

  if (recipeId !== undefined) {
    await ctx.db.runAsync(
      `UPDATE food SET name = ?, unit = ?, base_quantity = ?, kcal = ?, protein = ?,
         carbohydrate = ?, fat = ?, fiber = ?, yield = ?, favorite = ?, updated_at = ?
       WHERE id = ? AND type = 'recipe'`,
      [
        values.name,
        values.unit,
        values.baseQuantity,
        nutrition.kcal,
        nutrition.protein,
        nutrition.carbohydrate,
        nutrition.fat,
        nutrition.fiber,
        values.yieldQuantity,
        values.favorite ? 1 : 0,
        now,
        recipeId,
      ],
    );
  } else {
    recipeId = ctx.newId();
    await ctx.db.runAsync(
      `INSERT INTO food (id, updated_at, type, name, unit, base_quantity, kcal, protein,
         carbohydrate, fat, fiber, yield, favorite, archived)
       VALUES (?, ?, 'recipe', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        recipeId,
        now,
        values.name,
        values.unit,
        values.baseQuantity,
        nutrition.kcal,
        nutrition.protein,
        nutrition.carbohydrate,
        nutrition.fat,
        nutrition.fiber,
        values.yieldQuantity,
        values.favorite ? 1 : 0,
      ],
    );
  }

  await syncQuantityItems(ctx, 'recipeIngredient', recipeId, values.ingredients);
  return recipeId;
}

/** Calculates a recipe again from its ingredients' current values, after one of them changed. */
export async function recalculateRecipe(ctx: DbContext, recipeId: string): Promise<void> {
  const recipe = await getFood(ctx.db, recipeId);
  if (!recipe || recipe.type !== 'recipe' || recipe.yieldQuantity === null) return;

  const ingredients = await listRecipeIngredients(ctx.db, recipeId);
  const nutrition = await calculateRecipe(
    ctx.db,
    ingredients.map((item) => ({ foodId: item.ingredientId, quantity: item.quantity })),
    recipe.yieldQuantity,
    recipe.baseQuantity,
  );

  await ctx.db.runAsync(
    `UPDATE food SET kcal = ?, protein = ?, carbohydrate = ?, fat = ?, fiber = ?, updated_at = ?
     WHERE id = ?`,
    [
      nutrition.kcal,
      nutrition.protein,
      nutrition.carbohydrate,
      nutrition.fat,
      nutrition.fiber,
      ctx.now(),
      recipeId,
    ],
  );
}
