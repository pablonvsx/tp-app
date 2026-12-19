import type { DbContext, Queryable } from '../database-types';
import type { IsoDate } from '@/domain/types';

/** A day without a row is an incomplete day. */
export async function isDayCompleted(db: Queryable, date: IsoDate): Promise<boolean> {
  const row = await db.getFirstAsync<{ completed: number }>(
    'SELECT completed FROM day WHERE date = ?',
    [date],
  );
  return row?.completed === 1;
}

/** Marks the day complete or incomplete. The date identifies the row, so this is an upsert. */
export async function setDayCompleted(
  ctx: DbContext,
  date: IsoDate,
  completed: boolean,
): Promise<void> {
  await ctx.db.runAsync(
    `INSERT INTO day (date, updated_at, completed) VALUES (?, ?, ?)
     ON CONFLICT (date) DO UPDATE SET completed = excluded.completed, updated_at = excluded.updated_at`,
    [date, ctx.now(), completed ? 1 : 0],
  );
}

/** The days marked as complete from one date to another, both included. */
export async function listCompletedDays(
  db: Queryable,
  range: { from: IsoDate; to: IsoDate },
): Promise<IsoDate[]> {
  const rows = await db.getAllAsync<{ date: string }>(
    'SELECT date FROM day WHERE completed = 1 AND date >= ? AND date <= ? ORDER BY date',
    [range.from, range.to],
  );
  return rows.map((row) => row.date);
}
