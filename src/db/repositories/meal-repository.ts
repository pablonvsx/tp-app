import type { DbContext, Queryable } from '../database-types';
import { placeholders } from '../sql';
import { inTransaction } from '../transaction';
import { snapshotFromFood } from '@/domain/nutrition';
import type { IsoDate, Meal, MealItem, MealQuality, TimeOfDay } from '@/domain/types';
import type { MealValues } from '@/domain/validation-diet';
import { getFoodsByIds } from './food-repository';

interface MealRow {
  id: string;
  meal_type_id: string;
  date: string;
  time: string;
  note: string | null;
  quality: MealQuality | null;
}

interface ItemRow {
  id: string;
  meal_id: string;
  food_id: string;
  quantity: number;
  base_quantity: number;
  kcal: number;
  protein: number;
  carbohydrate: number;
  fat: number;
  fiber: number | null;
}

const MEAL_COLUMNS = 'id, meal_type_id, date, time, note, quality';
const ITEM_COLUMN_LIST = [
  'id',
  'meal_id',
  'food_id',
  'quantity',
  'base_quantity',
  'kcal',
  'protein',
  'carbohydrate',
  'fat',
  'fiber',
];
const ITEM_COLUMNS = ITEM_COLUMN_LIST.join(', ');
// For queries that join meal, where id would be ambiguous.
const ITEM_COLUMNS_FROM_MI = ITEM_COLUMN_LIST.map((column) => `mi.${column}`).join(', ');

const toItem = (row: ItemRow): MealItem => ({
  id: row.id,
  mealId: row.meal_id,
  foodId: row.food_id,
  quantity: row.quantity,
  baseQuantity: row.base_quantity,
  kcal: row.kcal,
  protein: row.protein,
  carbohydrate: row.carbohydrate,
  fat: row.fat,
  fiber: row.fiber,
});

async function withItems(db: Queryable, rows: readonly MealRow[]): Promise<Meal[]> {
  if (rows.length === 0) return [];

  // In slices, so a long history does not pass SQLite's limit of parameters.
  const itemRows: ItemRow[] = [];
  for (let start = 0; start < rows.length; start += 500) {
    const ids = rows.slice(start, start + 500).map((row) => row.id);
    itemRows.push(
      ...(await db.getAllAsync<ItemRow>(
        `SELECT ${ITEM_COLUMNS} FROM meal_item
         WHERE meal_id IN (${placeholders(ids.length)}) AND deleted_at IS NULL ORDER BY rowid`,
        ids,
      )),
    );
  }
  const itemsByMeal = new Map<string, MealItem[]>();
  for (const row of itemRows) {
    const list = itemsByMeal.get(row.meal_id) ?? [];
    list.push(toItem(row));
    itemsByMeal.set(row.meal_id, list);
  }

  return rows.map((row) => ({
    id: row.id,
    mealTypeId: row.meal_type_id,
    date: row.date,
    time: row.time,
    note: row.note,
    quality: row.quality,
    items: itemsByMeal.get(row.id) ?? [],
  }));
}

/** The meals of a day with their items, earliest first. */
export async function listMealsForDate(db: Queryable, date: IsoDate): Promise<Meal[]> {
  const rows = await db.getAllAsync<MealRow>(
    `SELECT ${MEAL_COLUMNS} FROM meal WHERE date = ? AND deleted_at IS NULL ORDER BY time, rowid`,
    [date],
  );
  return withItems(db, rows);
}

/** The meals from one date to another, both included, with their items, oldest first. */
export async function listMealsInRange(
  db: Queryable,
  range: { from: IsoDate; to: IsoDate },
): Promise<Meal[]> {
  const rows = await db.getAllAsync<MealRow>(
    `SELECT ${MEAL_COLUMNS} FROM meal WHERE date >= ? AND date <= ? AND deleted_at IS NULL
     ORDER BY date, time, rowid`,
    [range.from, range.to],
  );
  return withItems(db, rows);
}

/** The first day with a logged meal, or null when none was ever logged. */
export async function firstMealDate(db: Queryable): Promise<IsoDate | null> {
  const row = await db.getFirstAsync<{ first: string | null }>(
    'SELECT MIN(date) AS first FROM meal WHERE deleted_at IS NULL',
  );
  return row?.first ?? null;
}
export async function getMeal(db: Queryable, id: string): Promise<Meal | null> {
  const row = await db.getFirstAsync<MealRow>(
    `SELECT ${MEAL_COLUMNS} FROM meal WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  if (!row) return null;
  return (await withItems(db, [row]))[0];
}

/**
 * Creates a meal, or updates the one with `id`. Returns the saved id.
 * A new item copies the food's nutrition as it is now. An item that was already in the meal
 * keeps the copy it had and only takes the new quantity.
 */
export async function saveMeal(ctx: DbContext, values: MealValues, id?: string): Promise<string> {
  return inTransaction(ctx.db, async () => {
    const now = ctx.now();
    let mealId = id;

    if (mealId !== undefined) {
      await ctx.db.runAsync(
        `UPDATE meal SET meal_type_id = ?, date = ?, time = ?, note = ?, quality = ?, updated_at = ?
         WHERE id = ?`,
        [values.mealTypeId, values.date, values.time, values.note, values.quality, now, mealId],
      );
    } else {
      mealId = ctx.newId();
      await ctx.db.runAsync(
        `INSERT INTO meal (id, updated_at, meal_type_id, date, time, note, quality)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [mealId, now, values.mealTypeId, values.date, values.time, values.note, values.quality],
      );
    }

    const rows = await ctx.db.getAllAsync<{ id: string; food_id: string; quantity: number }>(
      'SELECT id, food_id, quantity FROM meal_item WHERE meal_id = ? AND deleted_at IS NULL',
      [mealId],
    );
    const existing = new Map(rows.map((row) => [row.food_id, row]));
    const foods = await getFoodsByIds(
      ctx.db,
      values.items.map((item) => item.foodId),
    );

    for (const item of values.items) {
      const row = existing.get(item.foodId);
      if (row) {
        existing.delete(item.foodId);
        if (row.quantity !== item.quantity) {
          await ctx.db.runAsync('UPDATE meal_item SET quantity = ?, updated_at = ? WHERE id = ?', [
            item.quantity,
            now,
            row.id,
          ]);
        }
        continue;
      }

      const food = foods.get(item.foodId);
      if (!food) throw new Error(`Food not found: ${item.foodId}`);
      const copy = snapshotFromFood(food);
      await ctx.db.runAsync(
        `INSERT INTO meal_item (id, updated_at, meal_id, food_id, quantity, base_quantity, kcal,
           protein, carbohydrate, fat, fiber)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ctx.newId(),
          now,
          mealId,
          item.foodId,
          item.quantity,
          copy.baseQuantity,
          copy.kcal,
          copy.protein,
          copy.carbohydrate,
          copy.fat,
          copy.fiber,
        ],
      );
    }

    for (const row of existing.values()) {
      await ctx.db.runAsync('UPDATE meal_item SET deleted_at = ?, updated_at = ? WHERE id = ?', [
        now,
        now,
        row.id,
      ]);
    }

    return mealId;
  });
}

/** Soft delete of the meal and its items. */
export async function deleteMeal(ctx: DbContext, id: string): Promise<void> {
  await inTransaction(ctx.db, async () => {
    const now = ctx.now();
    await ctx.db.runAsync(
      'UPDATE meal_item SET deleted_at = ?, updated_at = ? WHERE meal_id = ? AND deleted_at IS NULL',
      [now, now, id],
    );
    await ctx.db.runAsync('UPDATE meal SET deleted_at = ?, updated_at = ? WHERE id = ?', [
      now,
      now,
      id,
    ]);
  });
}

/** For "Repeat previous": the latest meal of the type before the given date and time. */
export async function previousMealOfType(
  db: Queryable,
  mealTypeId: string,
  before: { date: IsoDate; time: TimeOfDay },
): Promise<Meal | null> {
  const row = await db.getFirstAsync<MealRow>(
    `SELECT ${MEAL_COLUMNS} FROM meal
     WHERE meal_type_id = ? AND deleted_at IS NULL AND (date < ? OR (date = ? AND time < ?))
     ORDER BY date DESC, time DESC, rowid DESC LIMIT 1`,
    [mealTypeId, before.date, before.date, before.time],
  );
  if (!row) return null;
  return (await withItems(db, [row]))[0];
}

/** Ids of the foods logged most recently, latest first, for the "Recent" shortcut. */
export async function recentFoodIds(db: Queryable, limit = 30): Promise<string[]> {
  const rows = await db.getAllAsync<{ food_id: string }>(
    `SELECT mi.food_id FROM meal_item mi
     JOIN meal m ON m.id = mi.meal_id
     WHERE mi.deleted_at IS NULL AND m.deleted_at IS NULL
     GROUP BY mi.food_id
     ORDER BY MAX(m.date || ' ' || m.time) DESC, MAX(mi.rowid) DESC
     LIMIT ?`,
    [limit],
  );
  return rows.map((row) => row.food_id);
}

/** How many logged meals contain any of the foods. */
export async function countMealsWithFoods(
  db: Queryable,
  foodIds: readonly string[],
): Promise<number> {
  if (foodIds.length === 0) return 0;
  const row = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(DISTINCT mi.meal_id) AS n FROM meal_item mi
     JOIN meal m ON m.id = mi.meal_id
     WHERE mi.food_id IN (${placeholders(foodIds.length)})
       AND mi.deleted_at IS NULL AND m.deleted_at IS NULL`,
    [...foodIds],
  );
  return row?.n ?? 0;
}

/** The logged items of a food, in meals that were not deleted. */
export async function listItemsOfFood(db: Queryable, foodId: string): Promise<MealItem[]> {
  const rows = await db.getAllAsync<ItemRow>(
    `SELECT ${ITEM_COLUMNS_FROM_MI} FROM meal_item mi
     JOIN meal m ON m.id = mi.meal_id
     WHERE mi.food_id = ? AND mi.deleted_at IS NULL AND m.deleted_at IS NULL ORDER BY mi.rowid`,
    [foodId],
  );
  return rows.map(toItem);
}

/** Writes the copied nutrition of an item, for "Also to past entries". */
export async function updateItemNutrition(ctx: DbContext, item: MealItem): Promise<void> {
  await ctx.db.runAsync(
    `UPDATE meal_item SET base_quantity = ?, kcal = ?, protein = ?, carbohydrate = ?, fat = ?,
       fiber = ?, updated_at = ? WHERE id = ?`,
    [
      item.baseQuantity,
      item.kcal,
      item.protein,
      item.carbohydrate,
      item.fat,
      item.fiber,
      ctx.now(),
      item.id,
    ],
  );
}
