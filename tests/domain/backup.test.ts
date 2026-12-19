import {
  buildBackup,
  decideMerge,
  describeBackup,
  describeImportQuestion,
  describeImportResult,
  parseBackup,
  profilesToRetire,
  serializeBackup,
  type BackupRow,
} from '@/domain/backup';
import { BACKUP_TABLES, BACKUP_TABLE_NAMES, backupTable } from '@/domain/backup-tables';

const NOW = '2026-12-17T10:00:00.000Z';
const row = (id: string, updatedAt = NOW, extra: BackupRow = {}): BackupRow => ({
  id,
  updated_at: updatedAt,
  deleted_at: null,
  ...extra,
});

const options = {
  schemaVersion: 2,
  requiredRows: [
    { table: 'settings', id: 'settings-1' },
    { table: 'meal_type', id: 'other' },
  ],
};

/** A small valid file: the rows every backup has plus a food and a day. */
function validFile(overrides: Record<string, unknown> = {}) {
  return {
    format: 'tp-backup',
    format_version: 2,
    schema_version: 2,
    exported_at: NOW,
    tables: {
      settings: [row('settings-1', NOW, { margin_kcal: 100 })],
      meal_type: [row('other', NOW, { name: 'Other', sort_order: 6 })],
      food: [row('rice', NOW, { name: 'Rice', kcal: 130, fiber: null })],
      day: [{ date: '2026-12-16', updated_at: NOW, completed: 1 }],
    },
    ...overrides,
  };
}

const parse = (file: unknown, opts = options) => parseBackup(JSON.stringify(file), opts);

describe('BACKUP_TABLES', () => {
  it('lists each table once and keys `day` by date', () => {
    expect(new Set(BACKUP_TABLE_NAMES).size).toBe(BACKUP_TABLES.length);
    expect(backupTable('day')?.key).toBe('date');
    expect(backupTable('food')?.key).toBe('id');
    expect(backupTable('nothing')).toBeUndefined();
  });

  it('gives habit checks a natural key, so a merge keeps one mark per habit and day', () => {
    expect(backupTable('habit_check')?.naturalKey).toEqual(['habit_id', 'date']);
    expect(backupTable('food')?.naturalKey).toBeUndefined();
  });

  it('puts parents before the tables that reference them', () => {
    const position = (name: string) => BACKUP_TABLE_NAMES.indexOf(name);
    const pairs = [
      ['food', 'recipe_ingredient'],
      ['meal_type', 'meal'],
      ['meal', 'meal_item'],
      ['food', 'meal_item'],
      ['plan', 'plan_item'],
      ['meal_type', 'plan_item'],
      ['saved_meal', 'saved_meal_item'],
      ['workout', 'workout_log'],
      ['habit_category', 'habit'],
      ['habit', 'habit_check'],
    ];
    for (const [parent, child] of pairs) {
      expect(position(parent)).toBeLessThan(position(child));
    }
  });
});

describe('buildBackup and serializeBackup', () => {
  it('includes every table, empty ones too, in order', () => {
    const file = buildBackup({ food: [row('rice')] }, { schemaVersion: 2, exportedAt: NOW });

    expect(Object.keys(file.tables)).toEqual([...BACKUP_TABLE_NAMES]);
    expect(file.tables.food).toHaveLength(1);
    expect(file.tables.habit).toEqual([]);
  });

  it('writes the file with snake_case keys and reads it back unchanged', () => {
    const file = buildBackup(
      { settings: [row('settings-1')], meal_type: [row('other')], food: [row('rice')] },
      { schemaVersion: 2, exportedAt: NOW },
    );

    const text = serializeBackup(file);
    const parsed = parseBackup(text, options);

    expect(JSON.parse(text)).toMatchObject({
      format: 'tp-backup',
      format_version: 2,
      schema_version: 2,
      exported_at: NOW,
    });
    expect(parsed).toEqual({ ok: true, value: file });
  });
});

describe('parseBackup', () => {
  const error = (result: ReturnType<typeof parseBackup>) => (!result.ok ? result.errors.file : undefined);

  it('accepts a valid file and fills the tables it does not have', () => {
    const result = parse(validFile());

    expect(result.ok).toBe(true);
    expect(result.ok && result.value.tables.habit).toEqual([]);
    expect(result.ok && result.value.tables.food[0].name).toBe('Rice');
  });

  it('accepts a backup from an older database version', () => {
    expect(parse(validFile({ schema_version: 1 })).ok).toBe(true);
  });

  it('refuses a backup from a newer database version, saying to update', () => {
    expect(error(parse(validFile({ schema_version: 3 })))).toMatch(/newer version.*Update the app/);
  });

  it('refuses text that is not JSON and JSON that is not a backup', () => {
    expect(error(parseBackup('not json', options))).toBe('This file is not valid JSON.');
    expect(error(parseBackup('', options))).toBe('This file is not valid JSON.');
    expect(error(parse({ hello: 'world' }))).toBe('This is not a backup file from this app.');
    expect(error(parse([1, 2]))).toBe('This is not a backup file from this app.');
    expect(error(parse(null))).toBe('This is not a backup file from this app.');
  });

  it('refuses a backup of format 1, from before the database reset', () => {
    // Its database version is higher than the current one, which must not change the message.
    expect(error(parse(validFile({ format_version: 1, schema_version: 3 })))).toBe(
      'This backup is from an earlier version of the app and can no longer be imported.',
    );
  });

  it('refuses an unknown file format version and a bad database version', () => {
    expect(error(parse(validFile({ format_version: 3 })))).toMatch(/file format 3/);
    expect(error(parse(validFile({ schema_version: 'x' })))).toMatch(/database version/);
    expect(error(parse(validFile({ schema_version: 0 })))).toMatch(/database version/);
    expect(error(parse(validFile({ schema_version: 1.5 })))).toMatch(/database version/);
  });

  it('needs an export date and a tables object', () => {
    expect(error(parse(validFile({ exported_at: '' })))).toMatch(/export date/);
    expect(error(parse(validFile({ tables: [] })))).toBe('The backup has no data.');
  });

  it('refuses an unknown table and a table that is not a list', () => {
    const base = validFile().tables;

    expect(error(parse(validFile({ tables: { ...base, secrets: [] } })))).toBe(
      'The backup has an unknown table "secrets".',
    );
    expect(error(parse(validFile({ tables: { ...base, food: {} } })))).toBe('Table "food" must be a list.');
  });

  it('points at the row with a problem', () => {
    const base = validFile().tables;
    const withFood = (food: unknown[]) => parse(validFile({ tables: { ...base, food } }));

    expect(error(withFood([row('a'), 'oops']))).toBe('Table "food", row 2: not a record.');
    expect(error(withFood([{ updated_at: NOW }]))).toBe('Table "food", row 1: no "id".');
    expect(error(withFood([row('a'), row('a')]))).toBe('Table "food", row 2: "a" appears twice.');
    expect(error(withFood([{ id: 'a' }]))).toBe('Table "food", row 1: no "updated_at".');
    expect(error(withFood([{ ...row('a'), kcal: true }]))).toBe(
      'Table "food", row 1: invalid value in "kcal".',
    );
    expect(error(withFood([{ ...row('a'), name: { x: 1 } }]))).toMatch(/invalid value in "name"/);
    expect(error(withFood([{ ...row('a'), deleted_at: 5 }]))).toMatch(/invalid "deleted_at"/);
  });

  it('keys day rows by date', () => {
    const base = validFile().tables;

    expect(parse(validFile({ tables: { ...base, day: [{ updated_at: NOW, completed: 1 }] } })).ok).toBe(false);
    expect(parse(validFile()).ok).toBe(true);
  });

  it('refuses a file without the rows the app always creates', () => {
    const base = validFile().tables;

    expect(error(parse(validFile({ tables: { ...base, settings: [] } })))).toMatch(/may be damaged/);
    expect(error(parse(validFile({ tables: { ...base, meal_type: [row('lunch')] } })))).toMatch(
      /may be damaged/,
    );
  });
});

describe('describeBackup', () => {
  it('counts rows that were not deleted, per table and in total', () => {
    const file = buildBackup(
      {
        food: [row('a'), row('b'), row('c', NOW, { deleted_at: NOW })],
        day: [{ date: '2026-12-16', updated_at: NOW, completed: 1 }],
        water_log: [row('w')],
      },
      { schemaVersion: 2, exportedAt: NOW },
    );

    expect(describeBackup(file)).toEqual({
      exportedAt: NOW,
      schemaVersion: 2,
      records: 4,
      perTable: [
        { table: 'food', records: 2 },
        { table: 'day', records: 1 },
        { table: 'water_log', records: 1 },
      ],
    });
  });
});

describe('decideMerge', () => {
  const older = '2026-12-10T08:00:00.000Z';
  const newer = '2026-12-16T08:00:00.000Z';
  const alive = (updatedAt: string) => ({ updatedAt, deletedAt: null });

  it('inserts a row this phone does not have', () => {
    expect(decideMerge(undefined, row('a'))).toBe('insert');
  });

  it('takes the backup row when it is newer, keeps the local one when it is older or equal', () => {
    expect(decideMerge(alive(older), row('a', newer))).toBe('update');
    expect(decideMerge(alive(newer), row('a', older))).toBe('keep');
    expect(decideMerge(alive(newer), row('a', newer))).toBe('keep');
  });

  it('never brings back a row deleted on this phone, even if the backup is newer', () => {
    const local = { updatedAt: older, deletedAt: older };

    expect(decideMerge(local, row('a', newer))).toBe('keep');
  });

  it('brings a deletion from the backup, even if the local row was edited later', () => {
    expect(decideMerge(alive(newer), row('a', older, { deleted_at: older }))).toBe('update');
  });

  it('keeps a row deleted on both sides', () => {
    const local = { updatedAt: newer, deletedAt: newer };

    expect(decideMerge(local, row('a', older, { deleted_at: older }))).toBe('keep');
  });

  it('works for day rows, which have no deleted_at', () => {
    const day = { date: '2026-12-16', updated_at: newer, completed: 1 };

    expect(decideMerge(alive(older), day)).toBe('update');
    expect(decideMerge(alive(newer), { ...day, updated_at: older })).toBe('keep');
  });
});

describe('profilesToRetire', () => {
  const profile = (id: string, updatedAt: string, deletedAt: string | null = null) => ({
    id,
    updatedAt,
    deletedAt,
  });

  it('keeps nothing to retire for one profile or none', () => {
    expect(profilesToRetire([])).toEqual([]);
    expect(profilesToRetire([profile('a', NOW)])).toEqual([]);
  });

  it('keeps the profile updated last and retires the others', () => {
    expect(
      profilesToRetire([
        profile('a', '2026-12-01T00:00:00.000Z'),
        profile('b', '2026-12-10T00:00:00.000Z'),
        profile('c', '2026-12-05T00:00:00.000Z'),
      ]).sort(),
    ).toEqual(['a', 'c']);
  });

  it('on a tie, keeps the lowest id', () => {
    expect(profilesToRetire([profile('b', NOW), profile('a', NOW)])).toEqual(['b']);
  });

  it('ignores profiles that are already deleted', () => {
    expect(
      profilesToRetire([profile('a', '2026-12-20T00:00:00.000Z', NOW), profile('b', NOW)]),
    ).toEqual([]);
  });
});

describe('describeImportQuestion', () => {
  const description = { exportedAt: '2026-12-16T22:30:00.000Z', records: 214 };

  it('asks to merge, saying what stays', () => {
    const question = describeImportQuestion('merge', description);

    expect(question.title).toBe('Merge this backup?');
    expect(question.confirm).toBe('Merge');
    expect(question.message).toContain('Backup from 2026-12-16 with 214 records.');
    expect(question.message).toContain('What is on this phone stays.');
  });

  it('warns that replacing deletes what is on the phone', () => {
    const question = describeImportQuestion('replace', description);

    expect(question.title).toBe('Replace all data?');
    expect(question.confirm).toBe('Replace');
    expect(question.message).toContain('All data on this phone will be replaced');
    expect(question.message).toContain('Export first');
  });

  it('uses the singular for one record', () => {
    expect(describeImportQuestion('merge', { ...description, records: 1 }).message).toContain(
      'with 1 record.',
    );
  });
});

describe('describeImportResult', () => {
  it('reports what a merge did', () => {
    expect(describeImportResult({ inserted: 12, updated: 3, kept: 40 }, 'merge')).toBe(
      'Merged: 12 added, 3 updated, 40 already up to date.',
    );
  });

  it('says so when a merge changed nothing', () => {
    expect(describeImportResult({ inserted: 0, updated: 0, kept: 55 }, 'merge')).toBe(
      'Nothing to merge: this phone already has everything in the backup.',
    );
  });

  it('confirms a replace', () => {
    expect(describeImportResult({ inserted: 200, updated: 0, kept: 0 }, 'replace')).toBe(
      'All data was replaced with the backup.',
    );
  });
});
