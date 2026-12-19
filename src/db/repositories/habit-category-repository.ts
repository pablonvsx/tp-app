import type { DbContext, Queryable } from '../database-types';
import { inTransaction } from '../transaction';
import type { HabitCategory } from '@/domain/types';
import type { CategoryValues } from '@/domain/validation-routine';

interface CategoryRow {
  id: string;
  name: string;
  color: string;
  icon: string | null;
  habit_count: number;
}

export interface HabitCategoryWithCount extends HabitCategory {
  /** Habits in the category, archived ones included: they all move when the category is deleted. */
  habitCount: number;
}

const toCategory = (row: CategoryRow): HabitCategoryWithCount => ({
  id: row.id,
  name: row.name,
  color: row.color,
  icon: row.icon,
  habitCount: row.habit_count,
});

const SELECT = `SELECT c.id, c.name, c.color, c.icon,
    (SELECT COUNT(*) FROM habit h WHERE h.category_id = c.id AND h.deleted_at IS NULL) AS habit_count
  FROM habit_category c`;

/** Categories by name, each with its number of habits. */
export async function listHabitCategories(db: Queryable): Promise<HabitCategoryWithCount[]> {
  const rows = await db.getAllAsync<CategoryRow>(
    `${SELECT} WHERE c.deleted_at IS NULL ORDER BY c.name COLLATE NOCASE, c.id`,
  );
  return rows.map(toCategory);
}

export async function getHabitCategory(db: Queryable, id: string): Promise<HabitCategoryWithCount | null> {
  const row = await db.getFirstAsync<CategoryRow>(`${SELECT} WHERE c.id = ? AND c.deleted_at IS NULL`, [id]);
  return row ? toCategory(row) : null;
}

/** Creates a category, or updates the one with `id`. Returns the saved id. */
export async function saveHabitCategory(
  ctx: DbContext,
  values: CategoryValues,
  id?: string,
): Promise<string> {
  const now = ctx.now();

  if (id !== undefined) {
    await ctx.db.runAsync(
      'UPDATE habit_category SET name = ?, color = ?, icon = ?, updated_at = ? WHERE id = ?',
      [values.name, values.color, values.icon, now, id],
    );
    return id;
  }

  const newId = ctx.newId();
  await ctx.db.runAsync(
    'INSERT INTO habit_category (id, updated_at, name, color, icon) VALUES (?, ?, ?, ?, ?)',
    [newId, now, values.name, values.color, values.icon],
  );
  return newId;
}

export type DeleteCategoryResult =
  | 'deleted'
  /** The category has habits and no category to move them to was given. */
  | 'needs-target'
  /** The category to move to does not exist, was deleted, or is the one being deleted. */
  | 'bad-target';

/**
 * Soft delete. A category with habits needs `moveTo`: its habits go there first, all or nothing.
 */
export async function deleteHabitCategory(
  ctx: DbContext,
  id: string,
  moveTo?: string,
): Promise<DeleteCategoryResult> {
  return inTransaction(ctx.db, async () => {
    const count = await ctx.db.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM habit WHERE category_id = ? AND deleted_at IS NULL',
      [id],
    );
    const now = ctx.now();

    if ((count?.n ?? 0) > 0) {
      if (moveTo === undefined) return 'needs-target';
      const target =
        moveTo === id ? null : await getHabitCategory(ctx.db, moveTo);
      if (!target) return 'bad-target';

      await ctx.db.runAsync(
        `UPDATE habit SET category_id = ?, updated_at = ? WHERE category_id = ? AND deleted_at IS NULL`,
        [moveTo, now, id],
      );
    }

    await ctx.db.runAsync('UPDATE habit_category SET deleted_at = ?, updated_at = ? WHERE id = ?', [
      now,
      now,
      id,
    ]);
    return 'deleted';
  });
}
