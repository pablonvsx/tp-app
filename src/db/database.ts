/*
 * Database reset: the file name is the trigger. The schema was rewritten before the first closed
 * version, so the app opens a new, empty database. The old `tp.db` is left untouched and unused.
 */
import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate } from './migrate';
import { migrations } from './migrations';

export const DATABASE_NAME = 'tp-v2.db';

/** Passed to SQLiteProvider as onInit: per-connection pragmas, then pending migrations. */
export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  // Per connection, and a no-op inside a transaction, so it runs before the migrations.
  await db.execAsync('PRAGMA foreign_keys = ON');
  await migrate(db, migrations);
}
