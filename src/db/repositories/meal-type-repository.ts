import type { DbContext, Queryable } from '../database-types';
import { DEFAULT_MEAL_TYPE_IDS } from '../migrations/001-initial-schema';
import { inTransaction } from '../transaction';
import type { MealType } from '@/domain/types';

interface MealTypeRow {
  id: string;
  name: string;
  sort_order: number;
}

const toMealType = (row: MealTypeRow): MealType => ({
  id: row.id,
  name: row.name,
  sortOrder: row.sort_order,
});

export async function listMealTypes(db: Queryable): Promise<MealType[]> {
  const rows = await db.getAllAsync<MealTypeRow>(
    'SELECT id, name, sort_order FROM meal_type WHERE deleted_at IS NULL ORDER BY sort_order, id',
  );
  return rows.map(toMealType);
}

/** "Other" has no reference meal in the plan and is always available. */
export function isOtherMealType(id: string): boolean {
  return id === DEFAULT_MEAL_TYPE_IDS.other;
}

/** Adds a type at the end of the list. Returns its id. */
export async function addMealType(ctx: DbContext, name: string): Promise<string> {
  const last = await ctx.db.getFirstAsync<{ last: number | null }>(
    'SELECT MAX(sort_order) AS last FROM meal_type WHERE deleted_at IS NULL',
  );
  const id = ctx.newId();
  await ctx.db.runAsync(
    'INSERT INTO meal_type (id, updated_at, name, sort_order) VALUES (?, ?, ?, ?)',
    [id, ctx.now(), name.trim(), (last?.last ?? 0) + 1],
  );
  return id;
}

export async function renameMealType(ctx: DbContext, id: string, name: string): Promise<void> {
  await ctx.db.runAsync('UPDATE meal_type SET name = ?, updated_at = ? WHERE id = ?', [
    name.trim(),
    ctx.now(),
    id,
  ]);
}

/** Swaps the type with its neighbour. Does nothing at either end of the list. */
export async function moveMealType(
  ctx: DbContext,
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  await inTransaction(ctx.db, async () => {
    const types = await listMealTypes(ctx.db);
    const index = types.findIndex((type) => type.id === id);
    const neighbour = types[direction === 'up' ? index - 1 : index + 1];
    if (index < 0 || !neighbour) return;

    // Positions are rewritten for the whole list so they stay distinct.
    const order = types.map((type) => type.id);
    const neighbourIndex = direction === 'up' ? index - 1 : index + 1;
    order[index] = neighbour.id;
    order[neighbourIndex] = id;

    const now = ctx.now();
    for (const [position, typeId] of order.entries()) {
      await ctx.db.runAsync('UPDATE meal_type SET sort_order = ?, updated_at = ? WHERE id = ?', [
        position + 1,
        now,
        typeId,
      ]);
    }
  });
}

export type DeleteMealTypeResult = 'deleted' | 'in-use' | 'protected';

/** Soft delete. Refused while a meal or a plan item uses the type, and for "Other". */
export async function deleteMealType(ctx: DbContext, id: string): Promise<DeleteMealTypeResult> {
  if (isOtherMealType(id)) return 'protected';

  const uses = await ctx.db.getFirstAsync<{ n: number }>(
    `SELECT
       (SELECT COUNT(*) FROM meal WHERE meal_type_id = ? AND deleted_at IS NULL) +
       (SELECT COUNT(*) FROM plan_item WHERE meal_type_id = ? AND deleted_at IS NULL) AS n`,
    [id, id],
  );
  if ((uses?.n ?? 0) > 0) return 'in-use';

  const now = ctx.now();
  await ctx.db.runAsync('UPDATE meal_type SET deleted_at = ?, updated_at = ? WHERE id = ?', [
    now,
    now,
    id,
  ]);
  return 'deleted';
}
