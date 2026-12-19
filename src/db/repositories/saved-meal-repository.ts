import type { DbContext, Queryable } from '../database-types';
import { placeholders } from '../sql';
import { inTransaction } from '../transaction';
import type { SavedMeal } from '@/domain/types';
import { syncQuantityItems } from './item-sync';

interface SavedMealRow {
  id: string;
  name: string;
}

async function withItems(db: Queryable, rows: readonly SavedMealRow[]): Promise<SavedMeal[]> {
  if (rows.length === 0) return [];

  const itemRows = await db.getAllAsync<{ saved_meal_id: string; food_id: string; quantity: number }>(
    `SELECT saved_meal_id, food_id, quantity FROM saved_meal_item
     WHERE saved_meal_id IN (${placeholders(rows.length)}) AND deleted_at IS NULL ORDER BY rowid`,
    rows.map((row) => row.id),
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    items: itemRows
      .filter((item) => item.saved_meal_id === row.id)
      .map((item) => ({ foodId: item.food_id, quantity: item.quantity })),
  }));
}

/** Saved meals by name, each with its items. */
export async function listSavedMeals(db: Queryable): Promise<SavedMeal[]> {
  const rows = await db.getAllAsync<SavedMealRow>(
    'SELECT id, name FROM saved_meal WHERE deleted_at IS NULL ORDER BY name COLLATE NOCASE, id',
  );
  return withItems(db, rows);
}

export async function getSavedMeal(db: Queryable, id: string): Promise<SavedMeal | null> {
  const row = await db.getFirstAsync<SavedMealRow>(
    'SELECT id, name FROM saved_meal WHERE id = ? AND deleted_at IS NULL',
    [id],
  );
  if (!row) return null;
  return (await withItems(db, [row]))[0];
}

/** Creates a saved meal, or updates the one with `id`, with its items. Returns the saved id. */
export async function saveSavedMeal(
  ctx: DbContext,
  values: { name: string; items: readonly { foodId: string; quantity: number }[] },
  id?: string,
): Promise<string> {
  return inTransaction(ctx.db, async () => {
    const now = ctx.now();
    const name = values.name.trim();
    let savedId = id;

    if (savedId !== undefined) {
      await ctx.db.runAsync('UPDATE saved_meal SET name = ?, updated_at = ? WHERE id = ?', [
        name,
        now,
        savedId,
      ]);
    } else {
      savedId = ctx.newId();
      await ctx.db.runAsync('INSERT INTO saved_meal (id, updated_at, name) VALUES (?, ?, ?)', [
        savedId,
        now,
        name,
      ]);
    }

    await syncQuantityItems(ctx, 'savedMealItem', savedId, values.items);
    return savedId;
  });
}

/** Soft delete of the saved meal and its items. */
export async function deleteSavedMeal(ctx: DbContext, id: string): Promise<void> {
  await inTransaction(ctx.db, async () => {
    const now = ctx.now();
    await ctx.db.runAsync(
      `UPDATE saved_meal_item SET deleted_at = ?, updated_at = ?
       WHERE saved_meal_id = ? AND deleted_at IS NULL`,
      [now, now, id],
    );
    await ctx.db.runAsync('UPDATE saved_meal SET deleted_at = ?, updated_at = ? WHERE id = ?', [
      now,
      now,
      id,
    ]);
  });
}
