import type { DbContext, Queryable } from '../database-types';
import type { IsoDate, StretchLog, StretchRoutine } from '@/domain/types';
import type { StretchLogValues, StretchRoutineValues } from '@/domain/validation-routine';

interface RoutineRow {
  id: string;
  name: string;
  note: string | null;
  archived: number;
}

const ROUTINE_COLUMNS = 'id, name, note, archived';

const toRoutine = (row: RoutineRow): StretchRoutine => ({
  id: row.id,
  name: row.name,
  note: row.note,
  archived: row.archived === 1,
});

/** Routines by name. Archived ones leave the list unless asked for, and stay in the history. */
export async function listStretchRoutines(
  db: Queryable,
  options: { includeArchived?: boolean } = {},
): Promise<StretchRoutine[]> {
  const rows = await db.getAllAsync<RoutineRow>(
    `SELECT ${ROUTINE_COLUMNS} FROM stretch_routine
     WHERE deleted_at IS NULL ${options.includeArchived ? '' : 'AND archived = 0'}
     ORDER BY name COLLATE NOCASE, id`,
  );
  return rows.map(toRoutine);
}

export async function getStretchRoutine(db: Queryable, id: string): Promise<StretchRoutine | null> {
  const row = await db.getFirstAsync<RoutineRow>(
    `SELECT ${ROUTINE_COLUMNS} FROM stretch_routine WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  return row ? toRoutine(row) : null;
}

/** Creates a routine, or updates the one with `id`. Returns the saved id. */
export async function saveStretchRoutine(
  ctx: DbContext,
  values: StretchRoutineValues,
  id?: string,
): Promise<string> {
  const now = ctx.now();

  if (id !== undefined) {
    await ctx.db.runAsync(
      'UPDATE stretch_routine SET name = ?, note = ?, updated_at = ? WHERE id = ?',
      [values.name, values.note, now, id],
    );
    return id;
  }

  const newId = ctx.newId();
  await ctx.db.runAsync(
    'INSERT INTO stretch_routine (id, updated_at, name, note, archived) VALUES (?, ?, ?, ?, 0)',
    [newId, now, values.name, values.note],
  );
  return newId;
}

export async function setStretchRoutineArchived(
  ctx: DbContext,
  id: string,
  archived: boolean,
): Promise<void> {
  await ctx.db.runAsync('UPDATE stretch_routine SET archived = ?, updated_at = ? WHERE id = ?', [
    archived ? 1 : 0,
    ctx.now(),
    id,
  ]);
}

// ---- Logs ----

interface LogRow {
  id: string;
  routine_id: string;
  date: string;
  duration_min: number | null;
  note: string | null;
}

const LOG_COLUMNS = 'id, routine_id, date, duration_min, note';

const toLog = (row: LogRow): StretchLog => ({
  id: row.id,
  routineId: row.routine_id,
  date: row.date,
  durationMin: row.duration_min,
  note: row.note,
});

/** The logs from one date to another, both included, latest first. Routines archived or not. */
export async function listStretchLogs(
  db: Queryable,
  range: { from: IsoDate; to: IsoDate },
): Promise<StretchLog[]> {
  const rows = await db.getAllAsync<LogRow>(
    `SELECT ${LOG_COLUMNS} FROM stretch_log
     WHERE deleted_at IS NULL AND date >= ? AND date <= ?
     ORDER BY date DESC, rowid DESC`,
    [range.from, range.to],
  );
  return rows.map(toLog);
}

/** Logs a routine, or updates the log with `id` (the routine of a log does not change). */
export async function saveStretchLog(
  ctx: DbContext,
  routineId: string,
  values: StretchLogValues,
  id?: string,
): Promise<string> {
  const now = ctx.now();

  if (id !== undefined) {
    await ctx.db.runAsync(
      'UPDATE stretch_log SET date = ?, duration_min = ?, note = ?, updated_at = ? WHERE id = ?',
      [values.date, values.durationMin, values.note, now, id],
    );
    return id;
  }

  const newId = ctx.newId();
  await ctx.db.runAsync(
    `INSERT INTO stretch_log (id, updated_at, routine_id, date, duration_min, note)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [newId, now, routineId, values.date, values.durationMin, values.note],
  );
  return newId;
}

/** Soft delete: the row stays for merging on import. */
export async function deleteStretchLog(ctx: DbContext, id: string): Promise<void> {
  const now = ctx.now();
  await ctx.db.runAsync('UPDATE stretch_log SET deleted_at = ?, updated_at = ? WHERE id = ?', [
    now,
    now,
    id,
  ]);
}
