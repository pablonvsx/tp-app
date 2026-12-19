import type { DbContext, Queryable } from '../database-types';
import type { CardioMode, Effort, IsoDate, Workout, WorkoutLog, WorkoutType } from '@/domain/types';
import type { WorkoutLogValues, WorkoutValues } from '@/domain/validation-routine';

interface WorkoutRow {
  id: string;
  name: string;
  type: WorkoutType;
  cardio_mode: CardioMode | null;
  note: string | null;
  archived: number;
}

const WORKOUT_COLUMNS = 'id, name, type, cardio_mode, note, archived';

const toWorkout = (row: WorkoutRow): Workout => ({
  id: row.id,
  name: row.name,
  type: row.type,
  cardioMode: row.cardio_mode,
  note: row.note,
  archived: row.archived === 1,
});

/** Workouts by name. Archived ones leave the list unless asked for, and stay in the history. */
export async function listWorkouts(
  db: Queryable,
  options: { includeArchived?: boolean } = {},
): Promise<Workout[]> {
  const rows = await db.getAllAsync<WorkoutRow>(
    `SELECT ${WORKOUT_COLUMNS} FROM workout
     WHERE deleted_at IS NULL ${options.includeArchived ? '' : 'AND archived = 0'}
     ORDER BY name COLLATE NOCASE, id`,
  );
  return rows.map(toWorkout);
}

export async function getWorkout(db: Queryable, id: string): Promise<Workout | null> {
  const row = await db.getFirstAsync<WorkoutRow>(
    `SELECT ${WORKOUT_COLUMNS} FROM workout WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  return row ? toWorkout(row) : null;
}

/** Creates a workout, or updates the one with `id`. Returns the saved id. */
export async function saveWorkout(ctx: DbContext, values: WorkoutValues, id?: string): Promise<string> {
  const now = ctx.now();

  if (id !== undefined) {
    await ctx.db.runAsync(
      'UPDATE workout SET name = ?, type = ?, cardio_mode = ?, note = ?, updated_at = ? WHERE id = ?',
      [values.name, values.type, values.cardioMode, values.note, now, id],
    );
    return id;
  }

  const newId = ctx.newId();
  await ctx.db.runAsync(
    `INSERT INTO workout (id, updated_at, name, type, cardio_mode, note, archived)
     VALUES (?, ?, ?, ?, ?, ?, 0)`,
    [newId, now, values.name, values.type, values.cardioMode, values.note],
  );
  return newId;
}

export async function setWorkoutArchived(ctx: DbContext, id: string, archived: boolean): Promise<void> {
  await ctx.db.runAsync('UPDATE workout SET archived = ?, updated_at = ? WHERE id = ?', [
    archived ? 1 : 0,
    ctx.now(),
    id,
  ]);
}

// ---- Logs ----

interface LogRow {
  id: string;
  workout_id: string;
  date: string;
  duration_min: number;
  distance_km: number | null;
  note: string | null;
  active_kcal: number | null;
  effort: Effort | null;
}

const LOG_COLUMNS = 'id, workout_id, date, duration_min, distance_km, note, active_kcal, effort';

const toLog = (row: LogRow): WorkoutLog => ({
  id: row.id,
  workoutId: row.workout_id,
  date: row.date,
  durationMin: row.duration_min,
  distanceKm: row.distance_km,
  note: row.note,
  activeKcal: row.active_kcal,
  effort: row.effort,
});

/** The logs from one date to another, both included, latest first. Workouts archived or not. */
export async function listWorkoutLogs(
  db: Queryable,
  range: { from: IsoDate; to: IsoDate },
): Promise<WorkoutLog[]> {
  const rows = await db.getAllAsync<LogRow>(
    `SELECT ${LOG_COLUMNS} FROM workout_log
     WHERE deleted_at IS NULL AND date >= ? AND date <= ?
     ORDER BY date DESC, rowid DESC`,
    [range.from, range.to],
  );
  return rows.map(toLog);
}

export async function getWorkoutLog(db: Queryable, id: string): Promise<WorkoutLog | null> {
  const row = await db.getFirstAsync<LogRow>(
    `SELECT ${LOG_COLUMNS} FROM workout_log WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  return row ? toLog(row) : null;
}

/** Logs a workout, or updates the log with `id` (the workout of a log does not change). */
export async function saveWorkoutLog(
  ctx: DbContext,
  workoutId: string,
  values: WorkoutLogValues,
  id?: string,
): Promise<string> {
  const now = ctx.now();

  if (id !== undefined) {
    await ctx.db.runAsync(
      `UPDATE workout_log SET date = ?, duration_min = ?, distance_km = ?, note = ?, active_kcal = ?,
         effort = ?, updated_at = ?
       WHERE id = ?`,
      [
        values.date,
        values.durationMin,
        values.distanceKm,
        values.note,
        values.activeKcal,
        values.effort,
        now,
        id,
      ],
    );
    return id;
  }

  const newId = ctx.newId();
  await ctx.db.runAsync(
    `INSERT INTO workout_log
       (id, updated_at, workout_id, date, duration_min, distance_km, note, active_kcal, effort)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId,
      now,
      workoutId,
      values.date,
      values.durationMin,
      values.distanceKm,
      values.note,
      values.activeKcal,
      values.effort,
    ],
  );
  return newId;
}

/** Soft delete: the row stays for merging on import. */
export async function deleteWorkoutLog(ctx: DbContext, id: string): Promise<void> {
  const now = ctx.now();
  await ctx.db.runAsync('UPDATE workout_log SET deleted_at = ?, updated_at = ? WHERE id = ?', [
    now,
    now,
    id,
  ]);
}
