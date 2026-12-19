import type { DbContext } from '../database-types';

/** Tables whose rows are "a food and a quantity" under a parent row. */
const TARGETS = {
  recipeIngredient: { table: 'recipe_ingredient', parent: 'recipe_id', food: 'ingredient_id' },
  savedMealItem: { table: 'saved_meal_item', parent: 'saved_meal_id', food: 'food_id' },
} as const;

export type SyncTarget = keyof typeof TARGETS;

interface ExistingRow {
  id: string;
  food_id: string;
  quantity: number;
}

/**
 * Makes the rows under `parentId` match `items`: a food already there keeps its row (and gets
 * the new quantity), a new food gets a row, and a food no longer listed is soft deleted.
 * Does not open a transaction: the caller does.
 */
export async function syncQuantityItems(
  ctx: DbContext,
  target: SyncTarget,
  parentId: string,
  items: readonly { foodId: string; quantity: number }[],
): Promise<void> {
  const { table, parent, food } = TARGETS[target];
  const now = ctx.now();

  const rows = await ctx.db.getAllAsync<ExistingRow>(
    `SELECT id, ${food} AS food_id, quantity FROM ${table}
     WHERE ${parent} = ? AND deleted_at IS NULL`,
    [parentId],
  );
  const existing = new Map(rows.map((row) => [row.food_id, row]));

  for (const item of items) {
    const row = existing.get(item.foodId);
    if (row) {
      existing.delete(item.foodId);
      if (row.quantity !== item.quantity) {
        await ctx.db.runAsync(`UPDATE ${table} SET quantity = ?, updated_at = ? WHERE id = ?`, [
          item.quantity,
          now,
          row.id,
        ]);
      }
    } else {
      await ctx.db.runAsync(
        `INSERT INTO ${table} (id, updated_at, ${parent}, ${food}, quantity) VALUES (?, ?, ?, ?, ?)`,
        [ctx.newId(), now, parentId, item.foodId, item.quantity],
      );
    }
  }

  for (const row of existing.values()) {
    await ctx.db.runAsync(`UPDATE ${table} SET deleted_at = ?, updated_at = ? WHERE id = ?`, [
      now,
      now,
      row.id,
    ]);
  }
}
