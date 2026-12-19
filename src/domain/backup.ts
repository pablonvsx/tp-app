import { BACKUP_TABLES, backupTable } from './backup-tables';
import type { Validation } from './validation';

/*
 * The backup file: a JSON snapshot of every table, rows as plain objects with the database's
 * own column names. Building, checking and merging live here, with no access to the database.
 */

export const BACKUP_FORMAT = 'tp-backup';
export const BACKUP_FORMAT_VERSION = 2;

export type BackupValue = string | number | null;
export type BackupRow = Record<string, BackupValue>;

export interface BackupFile {
  /** Version of the file layout, not of the database. */
  formatVersion: number;
  /** PRAGMA user_version of the database that made the file. */
  schemaVersion: number;
  /** ISO instant of the export. */
  exportedAt: string;
  /** Every table, in the order of BACKUP_TABLES. A table with no rows is an empty list. */
  tables: Record<string, BackupRow[]>;
}

export function buildBackup(
  tables: Readonly<Record<string, readonly BackupRow[]>>,
  meta: { schemaVersion: number; exportedAt: string },
): BackupFile {
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: meta.schemaVersion,
    exportedAt: meta.exportedAt,
    tables: Object.fromEntries(
      BACKUP_TABLES.map((table) => [table.name, [...(tables[table.name] ?? [])]]),
    ),
  };
}

export function serializeBackup(file: BackupFile): string {
  return JSON.stringify({
    format: BACKUP_FORMAT,
    format_version: file.formatVersion,
    schema_version: file.schemaVersion,
    exported_at: file.exportedAt,
    tables: file.tables,
  });
}

// ---- Reading a file ----

export interface ParseOptions {
  /** The database version of this app. A backup from a newer one is refused. */
  schemaVersion: number;
  /** Rows every real backup has because the app creates them. A file without them is damaged. */
  requiredRows: readonly { table: string; id: string }[];
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const fail = (error: string): Validation<BackupFile, 'file'> => ({
  ok: false,
  errors: { file: error },
});

/** Checks the text of a file chosen by the user. The first problem found is the one reported. */
export function parseBackup(text: string, options: ParseOptions): Validation<BackupFile, 'file'> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail('This file is not valid JSON.');
  }

  if (!isPlainObject(raw) || raw.format !== BACKUP_FORMAT) {
    return fail('This is not a backup file from this app.');
  }

  const { format_version: formatVersion, schema_version: schemaVersion } = raw;
  // Checked before the database version, which restarted together with format 2.
  if (formatVersion === 1) {
    return fail('This backup is from an earlier version of the app and can no longer be imported.');
  }
  if (formatVersion !== BACKUP_FORMAT_VERSION) {
    return fail(`This backup uses file format ${String(formatVersion)}, which this app does not know.`);
  }
  if (typeof schemaVersion !== 'number' || !Number.isInteger(schemaVersion) || schemaVersion < 1) {
    return fail('The backup has no valid database version.');
  }
  if (schemaVersion > options.schemaVersion) {
    return fail(
      `This backup was made by a newer version of the app (database version ${schemaVersion}, ` +
        `this app has ${options.schemaVersion}). Update the app and try again.`,
    );
  }
  if (typeof raw.exported_at !== 'string' || raw.exported_at === '') {
    return fail('The backup has no export date.');
  }
  if (!isPlainObject(raw.tables)) return fail('The backup has no data.');

  const tables: Record<string, BackupRow[]> = Object.fromEntries(
    BACKUP_TABLES.map((table) => [table.name, []]),
  );

  for (const [name, rows] of Object.entries(raw.tables)) {
    const table = backupTable(name);
    if (!table) return fail(`The backup has an unknown table "${name}".`);
    if (!Array.isArray(rows)) return fail(`Table "${name}" must be a list.`);

    const keys = new Set<string>();
    for (const [index, row] of rows.entries()) {
      const where = `Table "${name}", row ${index + 1}`;
      if (!isPlainObject(row)) return fail(`${where}: not a record.`);

      for (const [column, value] of Object.entries(row)) {
        if (value !== null && typeof value !== 'string' && typeof value !== 'number') {
          return fail(`${where}: invalid value in "${column}".`);
        }
      }
      const key = row[table.key];
      if (typeof key !== 'string' || key === '') return fail(`${where}: no "${table.key}".`);
      if (keys.has(key)) return fail(`${where}: "${key}" appears twice.`);
      keys.add(key);
      if (typeof row.updated_at !== 'string' || row.updated_at === '') {
        return fail(`${where}: no "updated_at".`);
      }
      if (row.deleted_at !== undefined && row.deleted_at !== null && typeof row.deleted_at !== 'string') {
        return fail(`${where}: invalid "deleted_at".`);
      }
    }
    tables[name] = rows as BackupRow[];
  }

  for (const { table, id } of options.requiredRows) {
    const key = backupTable(table)?.key ?? 'id';
    if (!(tables[table] ?? []).some((row) => row[key] === id)) {
      return fail('The backup is missing data the app always has. It may be damaged.');
    }
  }

  return {
    ok: true,
    value: {
      formatVersion: BACKUP_FORMAT_VERSION,
      schemaVersion,
      exportedAt: raw.exported_at,
      tables,
    },
  };
}

export interface BackupDescription {
  exportedAt: string;
  schemaVersion: number;
  /** Rows that were not deleted, across every table. Shown before importing. */
  records: number;
  perTable: { table: string; records: number }[];
}

/** What the file holds, for the confirmation before an import. */
export function describeBackup(file: BackupFile): BackupDescription {
  const perTable = BACKUP_TABLES.map((table) => ({
    table: table.name,
    records: (file.tables[table.name] ?? []).filter((row) => row.deleted_at == null).length,
  }));
  return {
    exportedAt: file.exportedAt,
    schemaVersion: file.schemaVersion,
    records: perTable.reduce((sum, entry) => sum + entry.records, 0),
    perTable: perTable.filter((entry) => entry.records > 0),
  };
}

// ---- Merging ----

export type ImportMode = 'merge' | 'replace';

/** What the phone already has for a row of the backup. */
export interface MergeLocal {
  updatedAt: string;
  deletedAt: string | null;
}

export type MergeDecision = 'insert' | 'update' | 'keep';

/**
 * What to do with a row of the backup when merging into the data on this phone.
 * - Not on this phone: insert.
 * - Deleted on this phone: keep. A deleted row is never brought back.
 * - Deleted in the backup: update, so the deletion arrives.
 * - Otherwise the latest `updated_at` wins, and a tie keeps what is here.
 */
export function decideMerge(local: MergeLocal | undefined, incoming: BackupRow): MergeDecision {
  if (local === undefined) return 'insert';
  if (local.deletedAt !== null) return 'keep';
  if (incoming.deleted_at != null) return 'update';
  return String(incoming.updated_at) > local.updatedAt ? 'update' : 'keep';
}

export interface ProfileRef {
  id: string;
  updatedAt: string;
  deletedAt: string | null;
}

/**
 * The profile is a single record, but every phone creates its own with a different id, so a
 * merge can leave two. The one updated last stays (on a tie, the lowest id); the ids returned
 * are the other live ones, to be deleted.
 */
export function profilesToRetire(profiles: readonly ProfileRef[]): string[] {
  const live = profiles
    .filter((profile) => profile.deletedAt === null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
  return live.slice(1).map((profile) => profile.id);
}

// ---- Messages for the import screen ----

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** The question asked before an import, with the label of the confirm button. */
export function describeImportQuestion(
  mode: ImportMode,
  description: Pick<BackupDescription, 'exportedAt' | 'records'>,
): { title: string; message: string; confirm: string } {
  const source = `Backup from ${description.exportedAt.slice(0, 10)} with ${plural(
    description.records,
    'record',
    'records',
  )}.`;

  if (mode === 'merge') {
    return {
      title: 'Merge this backup?',
      message: `${source}\n\nWhat is on this phone stays. Records that are new or newer in the backup are added.`,
      confirm: 'Merge',
    };
  }
  return {
    title: 'Replace all data?',
    message: `${source}\n\nAll data on this phone will be replaced by the backup. Export first if you need what is here.`,
    confirm: 'Replace',
  };
}

/** What to tell the user once an import has finished. */
export function describeImportResult(
  counts: { inserted: number; updated: number; kept: number },
  mode: ImportMode,
): string {
  if (mode === 'replace') return 'All data was replaced with the backup.';
  if (counts.inserted === 0 && counts.updated === 0) {
    return 'Nothing to merge: this phone already has everything in the backup.';
  }
  return `Merged: ${counts.inserted} added, ${counts.updated} updated, ${counts.kept} already up to date.`;
}
