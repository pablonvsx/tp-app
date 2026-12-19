import type { DbContext, Queryable } from '../database-types';
import { latestWaterLog } from '@/domain/water';
import type { IsoDate, WaterLog } from '@/domain/types';
import type { WaterValues } from '@/domain/validation-diet';

interface WaterRow {
  id: string;
  date: string;
  time: string;
  ml: number;
}

const toWaterLog = (row: WaterRow): WaterLog => ({
  id: row.id,
  date: row.date,
  time: row.time,
  ml: row.ml,
});

/** The logs of a day, earliest first. */
export async function listWater(db: Queryable, date: IsoDate): Promise<WaterLog[]> {
  const rows = await db.getAllAsync<WaterRow>(
    `SELECT id, date, time, ml FROM water_log WHERE date = ? AND deleted_at IS NULL
     ORDER BY time, rowid`,
    [date],
  );
  return rows.map(toWaterLog);
}

export async function getWater(db: Queryable, id: string): Promise<WaterLog | null> {
  const row = await db.getFirstAsync<WaterRow>(
    'SELECT id, date, time, ml FROM water_log WHERE id = ? AND deleted_at IS NULL',
    [id],
  );
  return row ? toWaterLog(row) : null;
}

export async function addWater(ctx: DbContext, values: WaterValues): Promise<string> {
  const id = ctx.newId();
  await ctx.db.runAsync(
    'INSERT INTO water_log (id, updated_at, date, time, ml) VALUES (?, ?, ?, ?, ?)',
    [id, ctx.now(), values.date, values.time, values.ml],
  );
  return id;
}

export async function updateWater(ctx: DbContext, id: string, values: WaterValues): Promise<void> {
  await ctx.db.runAsync(
    'UPDATE water_log SET date = ?, time = ?, ml = ?, updated_at = ? WHERE id = ?',
    [values.date, values.time, values.ml, ctx.now(), id],
  );
}

/** Soft delete: the row stays for merging on import. */
export async function deleteWater(ctx: DbContext, id: string): Promise<void> {
  const now = ctx.now();
  await ctx.db.runAsync('UPDATE water_log SET deleted_at = ?, updated_at = ? WHERE id = ?', [
    now,
    now,
    id,
  ]);
}

/** Removes the latest log of the day, for the undo button. Returns it, or null if none. */
export async function undoLastWater(ctx: DbContext, date: IsoDate): Promise<WaterLog | null> {
  const last = latestWaterLog(await listWater(ctx.db, date));
  if (!last) return null;
  await deleteWater(ctx, last.id);
  return last;
}

/** The logs from one date to another, both included, oldest first. */
export async function listWaterInRange(
  db: Queryable,
  range: { from: IsoDate; to: IsoDate },
): Promise<WaterLog[]> {
  const rows = await db.getAllAsync<WaterRow>(
    `SELECT id, date, time, ml FROM water_log WHERE date >= ? AND date <= ? AND deleted_at IS NULL
     ORDER BY date, time, rowid`,
    [range.from, range.to],
  );
  return rows.map(toWaterLog);
}
