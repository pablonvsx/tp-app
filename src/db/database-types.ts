import type { MigrationDatabase } from './migrate';

export type SqlValue = string | number | null;

/** The slice of SQLiteDatabase (expo-sqlite) the repositories use, so tests can fake it. */
export interface Queryable extends MigrationDatabase {
  runAsync(sql: string, params?: SqlValue[]): Promise<unknown>;
  getFirstAsync<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
}

/** What a repository function needs: the database plus the sources of ids and time. */
export interface DbContext {
  db: Queryable;
  /** A new UUID. */
  newId(): string;
  /** The current instant as an ISO 8601 UTC string, used for updated_at and deleted_at. */
  now(): string;
}
