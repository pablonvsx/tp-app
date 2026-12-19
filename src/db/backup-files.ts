import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { Queryable } from './database-types';
import { buildCsv } from './csv-data';
import { exportBackup } from './repositories/backup-repository';
import type { CsvArea } from '@/domain/csv-export';
import type { IsoDate } from '@/domain/types';

/*
 * The only place that touches the phone's files for the backup. It uses native modules, so it
 * has no automated test: what it hands to and gets from the database layer is tested there.
 */

/** A backup is a few hundred kilobytes at most. Anything much bigger is not one. */
const MAX_BACKUP_BYTES = 50 * 1024 * 1024;

export const backupFileName = (date: IsoDate) => `tp-backup-${date}.json`;

/**
 * Writes the backup to a file in the app's cache and opens the system share sheet, so the user
 * can save it to Drive or Files, or send it. The cache file is overwritten by the next export.
 * Returns `unavailable` when the phone cannot share files.
 */
export async function shareBackup(db: Queryable, today: IsoDate): Promise<'shared' | 'unavailable'> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';

  const text = await exportBackup(db, new Date().toISOString());
  const file = new File(Paths.cache, backupFileName(today));
  file.create({ overwrite: true });
  await file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export backup' });
  return 'shared';
}

/** Writes the CSV of an area to the cache and opens the share sheet, like the backup. */
export async function shareCsv(
  db: Queryable,
  area: CsvArea,
  today: IsoDate,
): Promise<'shared' | 'unavailable'> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';

  const text = await buildCsv(db, area);
  const file = new File(Paths.cache, `tp-${area}-${today}.csv`);
  file.create({ overwrite: true });
  await file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: 'Export spreadsheet' });
  return 'shared';
}

/**
 * Opens the system file picker and reads the chosen file as text. Returns null when the user
 * cancels. Any file type can be picked; whether it is a backup is checked after reading.
 */
export async function pickBackupText(): Promise<string | null> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;

  if (picked.result.size > MAX_BACKUP_BYTES) {
    throw new Error('This file is too large to be a backup.');
  }
  return picked.result.text();
}
