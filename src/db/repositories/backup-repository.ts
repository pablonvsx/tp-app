import type { DbContext, Queryable } from '../database-types';
import { migrations } from '../migrations';
import { DEFAULT_MEAL_TYPE_IDS, SETTINGS_ID } from '../migrations/001-initial-schema';
import { placeholders } from '../sql';
import { inTransaction } from '../transaction';
import {
  buildBackup,
  decideMerge,
  parseBackup,
  profilesToRetire,
  serializeBackup,
  type BackupFile,
  type BackupRow,
  type ImportMode,
} from '@/domain/backup';
import { BACKUP_TABLES } from '@/domain/backup-tables';

/*
 * Reading every table into a backup and writing a backup back, in one transaction.
 * Table names come from BACKUP_TABLES; column names from the database itself (PRAGMA
 * table_info), and every column in a file is checked against them before it reaches SQL.
 */

/** The database version of this app, which is the number of migrations. */
const SCHEMA_VERSION = migrations.length;

/** Rows the app creates itself, so a real backup always has them. */
const REQUIRED_ROWS = [
  { table: 'settings', id: SETTINGS_ID },
  { table: 'meal_type', id: DEFAULT_MEAL_TYPE_IDS.other },
] as const;

/** Checks the text of a file and turns it into a backup. */
export function readBackup(text: string) {
  return parseBackup(text, { schemaVersion: SCHEMA_VERSION, requiredRows: REQUIRED_ROWS });
}

/** Every row of every table, deleted ones included, as the text of a backup file. */
export async function exportBackup(db: Queryable, exportedAt: string): Promise<string> {
  const tables: Record<string, BackupRow[]> = {};
  for (const table of BACKUP_TABLES) {
    tables[table.name] = await db.getAllAsync<BackupRow>(
      `SELECT * FROM ${table.name} ORDER BY rowid`,
    );
  }
  return serializeBackup(buildBackup(tables, { schemaVersion: SCHEMA_VERSION, exportedAt }));
}

export type { ImportMode };

export interface ImportCounts {
  inserted: number;
  updated: number;
  kept: number;
}

export interface ImportSummary extends ImportCounts {
  /** Only the tables the backup had rows for. */
  tables: Record<string, ImportCounts>;
}

async function loadColumns(db: Queryable): Promise<Map<string, Set<string>>> {
  const columns = new Map<string, Set<string>>();
  for (const table of BACKUP_TABLES) {
    const info = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table.name})`);
    columns.set(table.name, new Set(info.map((column) => column.name)));
  }
  return columns;
}

/** A file made by an older version lacks newer columns, but cannot have columns we do not know. */
function checkColumns(backup: BackupFile, columns: Map<string, Set<string>>): void {
  for (const table of BACKUP_TABLES) {
    const known = columns.get(table.name)!;
    for (const row of backup.tables[table.name] ?? []) {
      for (const column of Object.keys(row)) {
        if (!known.has(column)) {
          throw new Error(`The backup has a column this app does not know: "${table.name}.${column}".`);
        }
      }
    }
  }
}

async function insertRow(db: Queryable, table: string, row: BackupRow): Promise<void> {
  const names = Object.keys(row);
  await db.runAsync(
    `INSERT INTO ${table} (${names.join(', ')}) VALUES (${placeholders(names.length)})`,
    names.map((name) => row[name]),
  );
}

interface LiveNaturalKeys {
  columns: readonly string[];
  /** The live row for each natural key, written as the column values joined together. */
  rows: Map<string, { id: string; updatedAt: string }>;
}

const naturalKeyOf = (row: BackupRow, columns: readonly string[]) =>
  columns.map((column) => String(row[column])).join('\u0000');

async function loadLiveNaturalKeys(
  db: Queryable,
  table: string,
  columns: readonly string[],
): Promise<LiveNaturalKeys> {
  const rows = await db.getAllAsync<BackupRow>(
    `SELECT id, updated_at, ${columns.join(', ')} FROM ${table} WHERE deleted_at IS NULL`,
  );
  return {
    columns,
    rows: new Map(
      rows.map((row) => [
        naturalKeyOf(row, columns),
        { id: row.id as string, updatedAt: row.updated_at as string },
      ]),
    ),
  };
}

/**
 * Inserts a live row that has the natural key of another live row on this phone. The one updated
 * last stays alive and the other is deleted, so the unique index is not broken. Returns
 * `inserted` when the row of the file won and `kept` when it came in already deleted.
 */
async function insertBesideLiveRow(
  ctx: DbContext,
  table: string,
  row: BackupRow,
  live: LiveNaturalKeys,
): Promise<'inserted' | 'kept'> {
  const key = naturalKeyOf(row, live.columns);
  const existing = live.rows.get(key);

  if (existing && String(row.updated_at) <= existing.updatedAt) {
    await insertRow(ctx.db, table, { ...row, deleted_at: ctx.now() });
    return 'kept';
  }

  if (existing) {
    const now = ctx.now();
    await ctx.db.runAsync(`UPDATE ${table} SET deleted_at = ?, updated_at = ? WHERE id = ?`, [
      now,
      now,
      existing.id,
    ]);
  }
  await insertRow(ctx.db, table, row);
  live.rows.set(key, { id: row.id as string, updatedAt: String(row.updated_at) });
  return 'inserted';
}

async function updateRow(db: Queryable, table: string, key: string, row: BackupRow): Promise<void> {
  const names = Object.keys(row).filter((name) => name !== key);
  await db.runAsync(
    `UPDATE ${table} SET ${names.map((name) => `${name} = ?`).join(', ')} WHERE ${key} = ?`,
    [...names.map((name) => row[name]), row[key]],
  );
}

/**
 * Writes a checked backup into the database, all or nothing.
 * - `replace` deletes everything here first, then inserts what the file has.
 * - `merge` keeps what is here and brings in what is new or newer (see decideMerge).
 */
export async function importBackup(
  ctx: DbContext,
  backup: BackupFile,
  mode: ImportMode,
): Promise<ImportSummary> {
  return inTransaction(ctx.db, async () => {
    const columns = await loadColumns(ctx.db);
    checkColumns(backup, columns);

    const summary: ImportSummary = { inserted: 0, updated: 0, kept: 0, tables: {} };
    const count = (table: string, kind: keyof ImportCounts) => {
      summary[kind] += 1;
      const counts = (summary.tables[table] ??= { inserted: 0, updated: 0, kept: 0 });
      counts[kind] += 1;
    };

    if (mode === 'replace') {
      // Children first, so no foreign key is left pointing at a deleted parent.
      for (const table of [...BACKUP_TABLES].reverse()) {
        await ctx.db.runAsync(`DELETE FROM ${table.name}`);
      }
    }

    for (const table of BACKUP_TABLES) {
      const rows = backup.tables[table.name] ?? [];
      if (rows.length === 0) continue;

      if (mode === 'replace') {
        for (const row of rows) {
          await insertRow(ctx.db, table.name, row);
          count(table.name, 'inserted');
        }
        continue;
      }

      const deletedColumn = columns.get(table.name)!.has('deleted_at') ? 'deleted_at' : 'NULL AS deleted_at';
      const localRows = await ctx.db.getAllAsync<{
        key: string;
        updated_at: string;
        deleted_at: string | null;
      }>(`SELECT ${table.key} AS key, updated_at, ${deletedColumn} FROM ${table.name}`);
      const local = new Map(
        localRows.map((row) => [row.key, { updatedAt: row.updated_at, deletedAt: row.deleted_at }]),
      );

      const live = table.naturalKey
        ? await loadLiveNaturalKeys(ctx.db, table.name, table.naturalKey)
        : null;

      for (const row of rows) {
        const decision = decideMerge(local.get(row[table.key] as string), row);
        if (decision === 'insert' && live && row.deleted_at == null) {
          count(table.name, await insertBesideLiveRow(ctx, table.name, row, live));
          continue;
        }
        if (decision === 'insert') await insertRow(ctx.db, table.name, row);
        else if (decision === 'update') await updateRow(ctx.db, table.name, table.key, row);
        count(table.name, decision === 'insert' ? 'inserted' : decision === 'update' ? 'updated' : 'kept');
      }
    }

    if (mode === 'merge') await keepOneProfile(ctx);
    return summary;
  });
}

/** Two phones each have their own profile row; after a merge only the latest stays alive. */
async function keepOneProfile(ctx: DbContext): Promise<void> {
  const profiles = await ctx.db.getAllAsync<{
    id: string;
    updated_at: string;
    deleted_at: string | null;
  }>('SELECT id, updated_at, deleted_at FROM profile');

  const now = ctx.now();
  const retire = profilesToRetire(
    profiles.map((profile) => ({
      id: profile.id,
      updatedAt: profile.updated_at,
      deletedAt: profile.deleted_at,
    })),
  );
  for (const id of retire) {
    await ctx.db.runAsync('UPDATE profile SET deleted_at = ?, updated_at = ? WHERE id = ?', [
      now,
      now,
      id,
    ]);
  }
}
