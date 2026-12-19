import { migrations } from '@/db/migrations';
import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { addFactor } from '@/db/repositories/activity-factor-repository';
import {
  exportBackup,
  importBackup,
  readBackup,
  type ImportMode,
} from '@/db/repositories/backup-repository';
import { setDayCompleted } from '@/db/repositories/day-repository';
import { saveFood, saveRecipe } from '@/db/repositories/food-repository';
import { deleteMeal, saveMeal } from '@/db/repositories/meal-repository';
import { saveMeasurement } from '@/db/repositories/measurement-repository';
import { savePlan } from '@/db/repositories/plan-repository';
import { saveProfile } from '@/db/repositories/profile-repository';
import { saveSavedMeal } from '@/db/repositories/saved-meal-repository';
import { saveStretchLog, saveStretchRoutine } from '@/db/repositories/stretch-repository';
import { addWater } from '@/db/repositories/water-repository';
import { BACKUP_TABLES, BACKUP_TABLE_NAMES } from '@/domain/backup-tables';

import { foodValues, mealValues, recipeValues } from '../../support/diet-factory';
import {
  createMigratedContext,
  type TestDatabase,
} from '../../support/test-database';

const { breakfast: BREAKFAST, lunch: LUNCH } = DEFAULT_MEAL_TYPE_IDS;

type Context = Awaited<ReturnType<typeof createMigratedContext>>;

/** A phone with fictional data in almost every table. Ids start with `prefix`. */
async function phone(prefix: string, clock = '2026-12-16T10:00:00.000Z') {
  const phoneContext = await createMigratedContext();
  let counter = 0;
  phoneContext.ctx.newId = () => `${prefix}-${++counter}`;
  phoneContext.ctx.clock.value = clock;
  return phoneContext;
}

async function seed({ ctx }: Context) {
  const rice = await saveFood(ctx, foodValues('Rice', { kcal: 130 }));
  const beans = await saveFood(ctx, foodValues('Beans', { kcal: 90, fiber: 5 }));
  const stew = await saveRecipe(
    ctx,
    recipeValues('Stew', [
      { foodId: rice, quantity: 100 },
      { foodId: beans, quantity: 100 },
    ], { yieldQuantity: 300 }),
  );
  const lunch = await saveMeal(
    ctx,
    mealValues(LUNCH, [
      { foodId: rice, quantity: 150 },
      { foodId: stew, quantity: 200 },
    ], { quality: 'good', note: 'Home made' }),
  );
  await savePlan(
    ctx,
    { kcal: 2200, protein: 150, carbohydrate: 240, fat: 70, waterMl: 2500 },
    [{ mealTypeId: BREAKFAST, foodId: rice, quantity: 40 }],
    '2026-12-01',
  );
  await saveSavedMeal(ctx, { name: 'Usual', items: [{ foodId: beans, quantity: 80 }] });
  await addWater(ctx, { date: '2026-12-16', time: '08:00', ml: 250 });
  await saveMeasurement(ctx, {
    date: '2026-12-16',
    weight: 76.4,
    circumferences: {
      neck: 38, chest: null, waist: null, abdomen: 85, hip: null, armRight: null, armLeft: null,
      forearmRight: null, forearmLeft: null, thighRight: null, thighLeft: null, calfRight: null, calfLeft: null,
    },
    bodyFatReported: null,
    bodyFatSource: null,
  });
  await saveProfile(ctx, {
    name: 'Test User',
    sex: 'male',
    birthDate: '1990-06-15',
    heightCm: 175,
    goal: 'maintain',
    dailyActivityLevel: 'seated',
  });
  await addFactor(ctx, { value: 1.47, source: 'routine', effectiveFrom: '2026-12-01' });
  await setDayCompleted(ctx, '2026-12-15', true);
  const routine = await saveStretchRoutine(ctx, { name: 'Morning', note: null });
  await saveStretchLog(ctx, routine, { date: '2026-12-16', durationMin: null, note: null });
  return { rice, beans, stew, lunch };
}

/** Every row of every table, in a fixed order, to compare two databases. */
function dump(db: TestDatabase) {
  return Object.fromEntries(
    BACKUP_TABLES.map((table) => [
      table.name,
      JSON.parse(JSON.stringify(db.raw.prepare(`SELECT * FROM ${table.name} ORDER BY ${table.key}`).all())),
    ]),
  );
}

async function exported({ db, ctx }: Context) {
  const result = readBackup(await exportBackup(db, ctx.clock.value));
  if (!result.ok) throw new Error(result.errors.file);
  return result.value;
}

async function transfer(from: Context, to: Context, mode: ImportMode) {
  return importBackup(to.ctx, await exported(from), mode);
}

describe('exportBackup and readBackup', () => {
  it('writes every table, deleted rows included, as a file this app reads back', async () => {
    const source = await phone('a');
    const { lunch } = await seed(source);
    await deleteMeal(source.ctx, lunch);

    const backup = await exported(source);

    expect(Object.keys(backup.tables)).toEqual([...BACKUP_TABLE_NAMES]);
    expect(backup.schemaVersion).toBe(migrations.length);
    expect(backup.tables.food).toHaveLength(3);
    expect(backup.tables.meal[0].deleted_at).not.toBeNull();
    expect(backup.tables.meal_item.length).toBe(2);
    expect(backup.tables.settings).toHaveLength(1);
  });

  it('refuses a file from a newer database version', async () => {
    const source = await phone('a');
    const current = `"schema_version":${migrations.length}`;
    const text = (await exportBackup(source.db, 'x')).replace(current, `"schema_version":${migrations.length + 1}`);

    const result = readBackup(text);

    expect(!result.ok && result.errors.file).toMatch(/newer version/);
  });
});

describe('importBackup, replace', () => {
  it('copies one phone to another exactly', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');

    const summary = await transfer(source, target, 'replace');

    expect(dump(target.db)).toEqual(dump(source.db));
    expect(summary.updated).toBe(0);
    expect(summary.kept).toBe(0);
    expect(summary.tables.food.inserted).toBe(3);
  });

  it('removes what is on the phone and not in the file', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');
    const own = await saveFood(target.ctx, foodValues('Only on the target'));
    await saveMeal(target.ctx, mealValues(LUNCH, [{ foodId: own, quantity: 50 }]));

    await transfer(source, target, 'replace');

    expect(dump(target.db)).toEqual(dump(source.db));
    expect(target.db.raw.prepare("SELECT COUNT(*) AS n FROM food WHERE name = 'Only on the target'").get()).toEqual({ n: 0 });
  });

  it('accepts a row without one of the columns, leaving it empty', async () => {
    const source = await phone('a');
    await seed(source);
    const backup = await exported(source);
    for (const row of backup.tables.settings) delete row.first_use_dismissed_on;
    const target = await phone('b');

    await importBackup(target.ctx, backup, 'replace');

    expect(target.db.raw.prepare('SELECT first_use_dismissed_on FROM settings').get()).toEqual({
      first_use_dismissed_on: null,
    });
    expect(target.db.raw.prepare('SELECT COUNT(*) AS n FROM food').get()).toEqual({ n: 3 });
  });

  it('changes nothing when a row is refused by the database', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');
    await saveFood(target.ctx, foodValues('Keep me'));
    const before = dump(target.db);
    const backup = await exported(source);
    backup.tables.food[1].unit = 'kg'; // breaks the CHECK on food.unit, after other rows went in

    await expect(importBackup(target.ctx, backup, 'replace')).rejects.toThrow();

    expect(dump(target.db)).toEqual(before);
  });

  it('changes nothing when a row points at a record that does not exist', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');
    const before = dump(target.db);
    const backup = await exported(source);
    backup.tables.meal_item[0].food_id = 'missing';

    await expect(importBackup(target.ctx, backup, 'replace')).rejects.toThrow();

    expect(dump(target.db)).toEqual(before);
  });

  it('refuses a column the app does not know, before changing anything', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');
    const before = dump(target.db);
    const backup = await exported(source);
    backup.tables.food[0].secret = 'x';

    await expect(importBackup(target.ctx, backup, 'replace')).rejects.toThrow('"food.secret"');

    expect(dump(target.db)).toEqual(before);
  });
});

describe('importBackup, merge', () => {
  it('brings everything into a phone that has only the default data', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');

    const summary = await transfer(source, target, 'merge');

    expect(dump(target.db)).toEqual(dump(source.db));
    expect(summary.inserted).toBeGreaterThan(0);
    expect(summary.updated).toBe(0);
  });

  it('does nothing when the same file is imported again', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');
    await transfer(source, target, 'merge');
    const after = dump(target.db);

    const again = await transfer(source, target, 'merge');

    expect(again.inserted).toBe(0);
    expect(again.updated).toBe(0);
    expect(dump(target.db)).toEqual(after);
  });

  it('keeps what is only on this phone and adds what is only in the file', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');
    await saveFood(target.ctx, foodValues('Only here'));
    await saveWaterOnTarget(target);

    await transfer(source, target, 'merge');

    const names = target.db.raw.prepare('SELECT name FROM food ORDER BY name').all().map((row) => (row as { name: string }).name);
    expect(names).toEqual(['Beans', 'Only here', 'Rice', 'Stew']);
    expect(target.db.raw.prepare('SELECT COUNT(*) AS n FROM water_log').get()).toEqual({ n: 2 });
  });

  async function saveWaterOnTarget(target: Context) {
    await addWater(target.ctx, { date: '2026-12-16', time: '12:00', ml: 500 });
  }

  /** Two phones that start from the same data, then each edits the same food. */
  async function twoPhonesEditingRice(sourceEdit: string, targetEdit: string) {
    const source = await phone('a');
    const { rice } = await seed(source);
    const target = await phone('b');
    await transfer(source, target, 'replace');

    source.ctx.clock.value = sourceEdit;
    await saveFood(source.ctx, foodValues('Rice from A', { kcal: 111 }), rice);
    target.ctx.clock.value = targetEdit;
    await saveFood(target.ctx, foodValues('Rice from B', { kcal: 222 }), rice);
    return { source, target, rice };
  }

  const name = (db: TestDatabase, id: string) =>
    (db.raw.prepare('SELECT name FROM food WHERE id = ?').get(id) as { name: string }).name;

  it('takes the version of the file when it is newer', async () => {
    const { source, target, rice } = await twoPhonesEditingRice(
      '2026-12-19T09:00:00.000Z',
      '2026-12-18T09:00:00.000Z',
    );

    const summary = await transfer(source, target, 'merge');

    expect(name(target.db, rice)).toBe('Rice from A');
    expect(summary.tables.food.updated).toBe(1);
  });

  it('keeps the version on this phone when it is newer', async () => {
    const { source, target, rice } = await twoPhonesEditingRice(
      '2026-12-18T09:00:00.000Z',
      '2026-12-19T09:00:00.000Z',
    );

    await transfer(source, target, 'merge');

    expect(name(target.db, rice)).toBe('Rice from B');
  });

  it('does not bring back a meal that was deleted on this phone', async () => {
    const source = await phone('a');
    const { lunch } = await seed(source);
    const target = await phone('b');
    await transfer(source, target, 'replace');
    target.ctx.clock.value = '2026-12-17T10:00:00.000Z';
    await deleteMeal(target.ctx, lunch);
    source.ctx.clock.value = '2026-12-20T10:00:00.000Z';
    await saveMeal(source.ctx, mealValues(LUNCH, [{ foodId: 'a-1', quantity: 99 }], { note: 'edited later' }), lunch);

    await transfer(source, target, 'merge');

    expect(target.db.raw.prepare('SELECT deleted_at FROM meal WHERE id = ?').get(lunch)).toEqual({
      deleted_at: '2026-12-17T10:00:00.000Z',
    });
  });

  it('applies a deletion that comes in the file', async () => {
    const source = await phone('a');
    const { lunch } = await seed(source);
    const target = await phone('b');
    await transfer(source, target, 'replace');
    source.ctx.clock.value = '2026-12-17T10:00:00.000Z';
    await deleteMeal(source.ctx, lunch);

    await transfer(source, target, 'merge');

    expect(target.db.raw.prepare('SELECT deleted_at FROM meal WHERE id = ?').get(lunch)).toEqual({
      deleted_at: '2026-12-17T10:00:00.000Z',
    });
  });

  it('merges the day table by date', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');
    await setDayCompleted(target.ctx, '2026-12-15', false);
    target.ctx.clock.value = '2026-12-17T10:00:00.000Z';
    await setDayCompleted(target.ctx, '2026-12-15', false);

    await transfer(source, target, 'merge');

    // The file's row is older (made on the 16th), so this phone's value stays.
    expect(target.db.raw.prepare('SELECT completed FROM day').all()).toEqual([{ completed: 0 }]);
  });

  it('leaves one profile when each phone had its own', async () => {
    const source = await phone('a', '2026-12-10T10:00:00.000Z');
    await seed(source);
    const target = await phone('b', '2026-12-18T10:00:00.000Z');
    await saveProfile(target.ctx, {
      name: 'Newer profile',
      sex: 'female',
      birthDate: '1992-01-01',
      heightCm: 165,
      goal: 'lose',
      dailyActivityLevel: 'standing',
    });

    await transfer(source, target, 'merge');

    const live = target.db.raw
      .prepare('SELECT name FROM profile WHERE deleted_at IS NULL')
      .all() as { name: string }[];
    expect(live).toEqual([{ name: 'Newer profile' }]);
    expect(target.db.raw.prepare('SELECT COUNT(*) AS n FROM profile').get()).toEqual({ n: 2 });
  });

  it('keeps the profile of the file when it is the newer one', async () => {
    const source = await phone('a', '2026-12-18T10:00:00.000Z');
    await seed(source);
    const target = await phone('b', '2026-12-10T10:00:00.000Z');
    await saveProfile(target.ctx, {
      name: 'Older profile',
      sex: 'female',
      birthDate: '1992-01-01',
      heightCm: 165,
      goal: 'lose',
      dailyActivityLevel: 'standing',
    });

    await transfer(source, target, 'merge');

    expect(target.db.raw.prepare('SELECT name FROM profile WHERE deleted_at IS NULL').all()).toEqual([
      { name: 'Test User' },
    ]);
  });

  it('changes nothing when a row is refused by the database', async () => {
    const source = await phone('a');
    await seed(source);
    const target = await phone('b');
    await saveFood(target.ctx, foodValues('Keep me'));
    const before = dump(target.db);
    const backup = await exported(source);
    backup.tables.meal[0].meal_type_id = 'missing';

    await expect(importBackup(target.ctx, backup, 'merge')).rejects.toThrow();

    expect(dump(target.db)).toEqual(before);
  });
});

describe('importBackup, merge, habit checks of the same day', () => {
  /** Two phones with the same habit, each marking the same day with a row of its own. */
  async function twoPhonesMarkingTheSameDay(sourceUpdatedAt: string, targetUpdatedAt: string) {
    const source = await phone('a');
    const target = await phone('b');
    for (const { db } of [source, target]) {
      db.raw
        .prepare("INSERT INTO habit_category (id, updated_at, name, color) VALUES ('c1', 'x', 'Health', 'categorySky')")
        .run();
      db.raw
        .prepare("INSERT INTO habit (id, updated_at, category_id, name, created_on) VALUES ('h1', 'x', 'c1', 'Walk', '2026-12-01')")
        .run();
    }
    const mark = (db: TestDatabase, id: string, state: string, updatedAt: string) =>
      db.raw
        .prepare(
          "INSERT INTO habit_check (id, updated_at, habit_id, date, state) VALUES (?, ?, 'h1', '2026-12-10', ?)",
        )
        .run(id, updatedAt, state);
    mark(source.db, 'from-a', 'done', sourceUpdatedAt);
    mark(target.db, 'from-b', 'not_done', targetUpdatedAt);
    return { source, target };
  }

  const checks = (db: TestDatabase) =>
    db.raw.prepare('SELECT id, state, deleted_at FROM habit_check ORDER BY id').all();

  it('keeps the mark of the file when it is newer, and deletes the one on this phone', async () => {
    const { source, target } = await twoPhonesMarkingTheSameDay('2026-12-12T10:00:00.000Z', '2026-12-11T10:00:00.000Z');

    const summary = await transfer(source, target, 'merge');

    expect(checks(target.db)).toEqual([
      { id: 'from-a', state: 'done', deleted_at: null },
      { id: 'from-b', state: 'not_done', deleted_at: expect.any(String) },
    ]);
    expect(summary.tables.habit_check).toEqual({ inserted: 1, updated: 0, kept: 0 });
  });

  it('keeps the mark on this phone when it is newer, and brings the other in as deleted', async () => {
    const { source, target } = await twoPhonesMarkingTheSameDay('2026-12-11T10:00:00.000Z', '2026-12-12T10:00:00.000Z');

    const summary = await transfer(source, target, 'merge');

    expect(checks(target.db)).toEqual([
      { id: 'from-a', state: 'done', deleted_at: expect.any(String) },
      { id: 'from-b', state: 'not_done', deleted_at: null },
    ]);
    expect(summary.tables.habit_check).toEqual({ inserted: 0, updated: 0, kept: 1 });
  });

  it('leaves exactly one live mark and does nothing when the same file is imported again', async () => {
    const { source, target } = await twoPhonesMarkingTheSameDay('2026-12-12T10:00:00.000Z', '2026-12-11T10:00:00.000Z');
    await transfer(source, target, 'merge');
    const after = checks(target.db);

    const again = await transfer(source, target, 'merge');

    expect(again.inserted + again.updated).toBe(0);
    expect(checks(target.db)).toEqual(after);
    expect(target.db.raw.prepare('SELECT COUNT(*) AS n FROM habit_check WHERE deleted_at IS NULL').get()).toEqual({ n: 1 });
  });

  it('does not touch a mark that was cleared on one phone and made again with a new id', async () => {
    const { source, target } = await twoPhonesMarkingTheSameDay('2026-12-12T10:00:00.000Z', '2026-12-11T10:00:00.000Z');
    target.db.raw.prepare("UPDATE habit_check SET deleted_at = 'y' WHERE id = 'from-b'").run();

    await transfer(source, target, 'merge');

    expect(checks(target.db)).toEqual([
      { id: 'from-a', state: 'done', deleted_at: null },
      { id: 'from-b', state: 'not_done', deleted_at: 'y' },
    ]);
  });
});

describe('the list of backup tables', () => {
  it('has every table the migrations create, so none is left out of a backup', async () => {
    const { db } = await createMigratedContext();

    const tables = db.raw
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
      .all()
      .map((row) => (row as { name: string }).name)
      .sort();

    expect(tables).toEqual([...BACKUP_TABLE_NAMES].sort());
  });

  it('names a key column that exists in each table', async () => {
    const { db } = await createMigratedContext();

    for (const table of BACKUP_TABLES) {
      const columns = (db.raw.prepare(`PRAGMA table_info(${table.name})`).all() as { name: string }[]).map(
        (column) => column.name,
      );
      expect(columns).toContain(table.key);
    }
  });
});
