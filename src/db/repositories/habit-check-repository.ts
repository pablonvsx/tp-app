import type { DbContext, Queryable, SqlValue } from '../database-types';
import type { HabitCheck, HabitState, IsoDate } from '@/domain/types';

interface CheckRow {
  id: string;
  habit_id: string;
  date: string;
  state: HabitState;
  comment: string | null;
}

const COLUMNS = 'id, habit_id, date, state, comment';

const toCheck = (row: CheckRow): HabitCheck => ({
  id: row.id,
  habitId: row.habit_id,
  date: row.date,
  state: row.state,
  comment: row.comment,
});

/** The marks of every habit on one day. A day with no mark for a habit is empty. */
export async function listChecksForDate(db: Queryable, date: IsoDate): Promise<HabitCheck[]> {
  return listChecks(db, { from: date, to: date });
}

/**
 * Marks, oldest first. Filter by habit and by a range of dates (both ends included); with no
 * filter it returns every mark.
 */
export async function listChecks(
  db: Queryable,
  filter: { habitId?: string; from?: IsoDate; to?: IsoDate } = {},
): Promise<HabitCheck[]> {
  const conditions = ['deleted_at IS NULL'];
  const params: SqlValue[] = [];
  if (filter.habitId !== undefined) {
    conditions.push('habit_id = ?');
    params.push(filter.habitId);
  }
  if (filter.from !== undefined) {
    conditions.push('date >= ?');
    params.push(filter.from);
  }
  if (filter.to !== undefined) {
    conditions.push('date <= ?');
    params.push(filter.to);
  }

  const rows = await db.getAllAsync<CheckRow>(
    `SELECT ${COLUMNS} FROM habit_check WHERE ${conditions.join(' AND ')} ORDER BY date, rowid`,
    params,
  );
  return rows.map(toCheck);
}

async function liveCheck(db: Queryable, habitId: string, date: IsoDate) {
  return db.getFirstAsync<{ id: string }>(
    'SELECT id FROM habit_check WHERE habit_id = ? AND date = ? AND deleted_at IS NULL',
    [habitId, date],
  );
}

/**
 * Marks a habit on a day, or clears the mark with `null`. Changing a mark keeps its comment.
 * Clearing is a soft delete (the comment goes with it), and marking the day again adds a new row.
 */
export async function setHabitState(
  ctx: DbContext,
  habitId: string,
  date: IsoDate,
  state: HabitState | null,
): Promise<void> {
  const now = ctx.now();
  const existing = await liveCheck(ctx.db, habitId, date);

  if (state === null) {
    if (existing) {
      await ctx.db.runAsync('UPDATE habit_check SET deleted_at = ?, updated_at = ? WHERE id = ?', [
        now,
        now,
        existing.id,
      ]);
    }
    return;
  }

  if (existing) {
    await ctx.db.runAsync('UPDATE habit_check SET state = ?, updated_at = ? WHERE id = ?', [
      state,
      now,
      existing.id,
    ]);
    return;
  }

  await ctx.db.runAsync(
    'INSERT INTO habit_check (id, updated_at, habit_id, date, state) VALUES (?, ?, ?, ?, ?)',
    [ctx.newId(), now, habitId, date, state],
  );
}

/**
 * Sets or clears the comment of a marked day. A day with no mark cannot have a comment, and the
 * answer is false then.
 */
export async function setHabitComment(
  ctx: DbContext,
  habitId: string,
  date: IsoDate,
  comment: string | null,
): Promise<boolean> {
  const existing = await liveCheck(ctx.db, habitId, date);
  if (!existing) return false;

  await ctx.db.runAsync('UPDATE habit_check SET comment = ?, updated_at = ? WHERE id = ?', [
    comment,
    ctx.now(),
    existing.id,
  ]);
  return true;
}
