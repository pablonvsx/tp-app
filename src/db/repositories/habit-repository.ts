import type { DbContext, Queryable } from '../database-types';
import { parseReminderDays, serializeReminderDays } from '@/domain/reminder-days';
import type { Habit, IsoDate } from '@/domain/types';
import type { HabitValues } from '@/domain/validation-routine';

interface HabitRow {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  why: string | null;
  reminder_time: string | null;
  reminder_days: string | null;
  created_on: string;
  archived: number;
}

const COLUMNS =
  'id, category_id, name, description, why, reminder_time, reminder_days, created_on, archived';

const toHabit = (row: HabitRow): Habit => ({
  id: row.id,
  categoryId: row.category_id,
  name: row.name,
  description: row.description,
  why: row.why,
  reminderTime: row.reminder_time,
  reminderDays: parseReminderDays(row.reminder_days),
  createdOn: row.created_on,
  archived: row.archived === 1,
});

/** Habits by name. Archived ones leave the list unless asked for, and stay in the history. */
export async function listHabits(
  db: Queryable,
  options: { includeArchived?: boolean } = {},
): Promise<Habit[]> {
  const rows = await db.getAllAsync<HabitRow>(
    `SELECT ${COLUMNS} FROM habit
     WHERE deleted_at IS NULL ${options.includeArchived ? '' : 'AND archived = 0'}
     ORDER BY name COLLATE NOCASE, id`,
  );
  return rows.map(toHabit);
}

export async function getHabit(db: Queryable, id: string): Promise<Habit | null> {
  const row = await db.getFirstAsync<HabitRow>(
    `SELECT ${COLUMNS} FROM habit WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  return row ? toHabit(row) : null;
}

const reminderColumns = (values: HabitValues) => [
  values.reminder?.time ?? null,
  values.reminder ? serializeReminderDays(values.reminder.days) : null,
];

/** Creates a habit. `today` becomes `created_on`, so earlier days never ask for a mark. */
export async function createHabit(ctx: DbContext, values: HabitValues, today: IsoDate): Promise<string> {
  const id = ctx.newId();
  await ctx.db.runAsync(
    `INSERT INTO habit (id, updated_at, category_id, name, description, why, reminder_time,
       reminder_days, created_on, archived)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      id,
      ctx.now(),
      values.categoryId,
      values.name,
      values.description,
      values.why,
      ...reminderColumns(values),
      today,
    ],
  );
  return id;
}

/** Updates a habit. `created_on` and the archived flag do not change. */
export async function updateHabit(ctx: DbContext, id: string, values: HabitValues): Promise<void> {
  await ctx.db.runAsync(
    `UPDATE habit SET category_id = ?, name = ?, description = ?, why = ?, reminder_time = ?,
       reminder_days = ?, updated_at = ? WHERE id = ?`,
    [
      values.categoryId,
      values.name,
      values.description,
      values.why,
      ...reminderColumns(values),
      ctx.now(),
      id,
    ],
  );
}

export async function setHabitArchived(ctx: DbContext, id: string, archived: boolean): Promise<void> {
  await ctx.db.runAsync('UPDATE habit SET archived = ?, updated_at = ? WHERE id = ?', [
    archived ? 1 : 0,
    ctx.now(),
    id,
  ]);
}
