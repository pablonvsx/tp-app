import { DatabaseSync } from 'node:sqlite';

import type { DbContext, Queryable, SqlValue } from '@/db/database-types';
import { migrate } from '@/db/migrate';
import { migrations } from '@/db/migrations';

export interface TestDatabase extends Queryable {
  /** Synchronous access for assertions. */
  raw: DatabaseSync;
}

/**
 * In-memory SQLite from Node's built-in module, wrapped in the same surface the app uses
 * from expo-sqlite. Test only: the app uses expo-sqlite.
 */
export function createTestDatabase(): TestDatabase {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON');

  return {
    raw,
    async execAsync(sql) {
      raw.exec(sql);
    },
    async runAsync(sql, params: SqlValue[] = []) {
      return raw.prepare(sql).run(...params);
    },
    async getFirstAsync<T>(sql: string, params: SqlValue[] = []) {
      return (raw.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async getAllAsync<T>(sql: string, params: SqlValue[] = []) {
      return raw.prepare(sql).all(...params) as T[];
    },
  };
}

/**
 * A context with predictable ids (id-1, id-2, ...) and a clock the test can move.
 * `clock.value` is the ISO instant returned by now().
 */
export function createTestContext(db: TestDatabase): DbContext & { clock: { value: string } } {
  let counter = 0;
  const clock = { value: '2026-12-16T10:00:00.000Z' };
  return {
    db,
    clock,
    newId: () => `id-${++counter}`,
    now: () => clock.value,
  };
}

/** A fully migrated in-memory database with a test context, ready for repository tests. */
export async function createMigratedContext() {
  const db = createTestDatabase();
  await migrate(db, migrations);
  return { db, ctx: createTestContext(db) };
}
