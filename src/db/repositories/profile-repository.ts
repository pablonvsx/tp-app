import type { DbContext, Queryable } from '../database-types';
import type { DailyActivityLevel, Goal, Profile, Sex } from '@/domain/types';

interface ProfileRow {
  id: string;
  name: string;
  sex: Sex;
  birth_date: string;
  height_cm: number;
  goal: Goal;
  daily_activity_level: DailyActivityLevel;
}

const COLUMNS = 'id, name, sex, birth_date, height_cm, goal, daily_activity_level';

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    sex: row.sex,
    birthDate: row.birth_date,
    heightCm: row.height_cm,
    goal: row.goal,
    dailyActivityLevel: row.daily_activity_level,
  };
}

/** The single profile row, or null before first use. */
export async function getProfile(db: Queryable): Promise<Profile | null> {
  const row = await db.getFirstAsync<ProfileRow>(
    `SELECT ${COLUMNS} FROM profile WHERE deleted_at IS NULL LIMIT 1`,
  );
  return row ? toProfile(row) : null;
}

/** Creates the profile, or updates it when it already exists. */
export async function saveProfile(
  ctx: DbContext,
  values: Omit<Profile, 'id'>,
): Promise<Profile> {
  const existing = await getProfile(ctx.db);
  const id = existing?.id ?? ctx.newId();
  const now = ctx.now();

  if (existing) {
    await ctx.db.runAsync(
      `UPDATE profile SET name = ?, sex = ?, birth_date = ?, height_cm = ?, goal = ?,
        daily_activity_level = ?, updated_at = ? WHERE id = ?`,
      [
        values.name,
        values.sex,
        values.birthDate,
        values.heightCm,
        values.goal,
        values.dailyActivityLevel,
        now,
        id,
      ],
    );
  } else {
    await ctx.db.runAsync(
      `INSERT INTO profile (${COLUMNS}, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        values.name,
        values.sex,
        values.birthDate,
        values.heightCm,
        values.goal,
        values.dailyActivityLevel,
        now,
      ],
    );
  }

  return { id, ...values };
}
