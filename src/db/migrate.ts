/** Minimal database surface the runner needs. SQLiteDatabase from expo-sqlite satisfies it. */
export interface MigrationDatabase {
  execAsync(sql: string): Promise<void>;
  getFirstAsync<T>(sql: string): Promise<T | null>;
}

export interface Migration {
  /** Equals the PRAGMA user_version after the migration is applied. Starts at 1, no gaps. */
  version: number;
  name: string;
  sql: string;
}

/**
 * Applies pending migrations in order, each one in its own transaction.
 * The version lives in PRAGMA user_version. An applied migration is never edited: add another one.
 * Returns the version the database ended up at.
 */
export async function migrate(
  db: MigrationDatabase,
  migrations: readonly Migration[],
): Promise<number> {
  migrations.forEach((migration, index) => {
    if (migration.version !== index + 1) {
      throw new Error(
        `Migration "${migration.name}" has version ${migration.version}, expected ${index + 1}`,
      );
    }
  });

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  const latest = migrations.length;

  if (current > latest) {
    throw new Error(
      `Database version ${current} is newer than this app supports (${latest}). Update the app.`,
    );
  }

  for (const migration of migrations.slice(current)) {
    await db.execAsync('BEGIN');
    try {
      await db.execAsync(migration.sql);
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
      await db.execAsync('COMMIT');
    } catch (error) {
      await db.execAsync('ROLLBACK');
      throw error;
    }
  }

  return latest;
}
