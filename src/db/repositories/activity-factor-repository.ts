import type { DbContext, Queryable } from '../database-types';
import type { ActivityFactor, ActivityFactorSource, IsoDate } from '@/domain/types';

interface ActivityFactorRow {
  id: string;
  effective_from: string;
  value: number;
  source: ActivityFactorSource;
}

const toActivityFactor = (row: ActivityFactorRow): ActivityFactor => ({
  id: row.id,
  effectiveFrom: row.effective_from,
  value: row.value,
  source: row.source,
});

/** The factor in effect on `date`: the latest one that started on or before it. */
export async function getEffectiveFactor(
  db: Queryable,
  date: IsoDate,
): Promise<ActivityFactor | null> {
  const row = await db.getFirstAsync<ActivityFactorRow>(
    `SELECT id, effective_from, value, source FROM activity_factor
     WHERE deleted_at IS NULL AND effective_from <= ?
     ORDER BY effective_from DESC LIMIT 1`,
    [date],
  );
  return row ? toActivityFactor(row) : null;
}

/**
 * Records a factor from `effectiveFrom` on. Past days keep the factor that was in effect on
 * them. A second change on the same date replaces the first one.
 */
export async function addFactor(
  ctx: DbContext,
  factor: { value: number; source: ActivityFactorSource; effectiveFrom: IsoDate },
): Promise<void> {
  const now = ctx.now();
  const sameDay = await ctx.db.getFirstAsync<{ id: string }>(
    'SELECT id FROM activity_factor WHERE effective_from = ? AND deleted_at IS NULL',
    [factor.effectiveFrom],
  );

  if (sameDay) {
    await ctx.db.runAsync(
      'UPDATE activity_factor SET value = ?, source = ?, updated_at = ? WHERE id = ?',
      [factor.value, factor.source, now, sameDay.id],
    );
    return;
  }

  await ctx.db.runAsync(
    `INSERT INTO activity_factor (id, effective_from, value, source, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
    [ctx.newId(), factor.effectiveFrom, factor.value, factor.source, now],
  );
}

/** Every factor, oldest first. */
export async function listFactors(db: Queryable): Promise<ActivityFactor[]> {
  const rows = await db.getAllAsync<ActivityFactorRow>(
    `SELECT id, effective_from, value, source FROM activity_factor
     WHERE deleted_at IS NULL ORDER BY effective_from, rowid`,
  );
  return rows.map(toActivityFactor);
}
