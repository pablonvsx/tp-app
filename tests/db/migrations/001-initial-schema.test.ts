import { migrate } from '@/db/migrate';
import {
  DEFAULT_MEAL_TYPE_IDS,
  SETTINGS_ID,
  initialSchema,
} from '@/db/migrations/001-initial-schema';

import { createTestDatabase, type TestDatabase } from '../../support/test-database';

const NOW = '2026-12-16T12:00:00.000Z';

// Columns beyond id, updated_at and deleted_at, exactly as in docs/data-model.md.
const TABLE_COLUMNS: Record<string, string[]> = {
  food: [
    'type', 'name', 'unit', 'base_quantity', 'kcal', 'protein', 'carbohydrate', 'fat', 'fiber',
    'yield', 'favorite', 'archived',
  ],
  recipe_ingredient: ['recipe_id', 'ingredient_id', 'quantity'],
  meal_type: ['name', 'sort_order'],
  meal: ['meal_type_id', 'date', 'time', 'note', 'quality'],
  meal_item: [
    'meal_id', 'food_id', 'quantity', 'base_quantity', 'kcal', 'protein', 'carbohydrate', 'fat',
    'fiber',
  ],
  plan: ['effective_from', 'kcal', 'protein', 'carbohydrate', 'fat', 'water_ml'],
  plan_item: ['plan_id', 'meal_type_id', 'food_id', 'quantity'],
  saved_meal: ['name'],
  saved_meal_item: ['saved_meal_id', 'food_id', 'quantity'],
  profile: ['name', 'sex', 'birth_date', 'height_cm', 'goal', 'daily_activity_level'],
  activity_factor: ['effective_from', 'value', 'source'],
  measurement: [
    'date', 'weight', 'neck', 'chest', 'waist', 'abdomen', 'hip', 'arm_right', 'arm_left',
    'forearm_right', 'forearm_left', 'thigh_right', 'thigh_left', 'calf_right', 'calf_left',
    'body_fat_reported', 'body_fat_source',
  ],
  water_log: ['date', 'time', 'ml'],
  workout: ['name', 'type', 'cardio_mode', 'note', 'archived'],
  workout_log: ['workout_id', 'date', 'duration_min', 'distance_km', 'note', 'active_kcal', 'effort'],
  stretch_routine: ['name', 'note', 'archived'],
  stretch_log: ['routine_id', 'date', 'duration_min', 'note'],
  habit_category: ['name', 'color', 'icon'],
  habit: [
    'category_id', 'name', 'description', 'why', 'reminder_time', 'reminder_days', 'created_on',
    'archived',
  ],
  habit_check: ['habit_id', 'date', 'state', 'comment'],
  notification: ['type', 'time', 'days', 'items', 'enabled'],
  settings: ['margin_kcal', 'theme', 'suggestion_answered_on', 'first_use_dismissed_on'],
};

const COMMON_COLUMNS = ['id', 'updated_at', 'deleted_at'];

let db: TestDatabase;

const columnsOf = (table: string) =>
  (db.raw.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(
    (column) => column.name,
  );

const insert = (table: string, values: Record<string, unknown>) => {
  const columns = Object.keys(values);
  db.raw
    .prepare(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    )
    .run(...(Object.values(values) as (string | number | null)[]));
};

const withCommon = (id: string, values: Record<string, unknown> = {}) => ({
  id,
  updated_at: NOW,
  ...values,
});

const addHabit = () => {
  insert('habit_category', withCommon('c1', { name: 'Health', color: 'categorySky' }));
  insert('habit', withCommon('h1', { category_id: 'c1', name: 'Walk', created_on: '2026-12-01' }));
};

const check = (id: string, extra: Record<string, unknown> = {}) =>
  withCommon(id, { habit_id: 'h1', date: '2026-12-16', state: 'done', ...extra });

beforeEach(async () => {
  db = createTestDatabase();
  // Only migration 1: this file describes version 1 of the database, which never changes.
  await migrate(db, [initialSchema]);
});

describe('migration 1: initial schema', () => {
  it('creates exactly the tables of the data model', () => {
    const tables = (
      db.raw
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
        .all() as { name: string }[]
    ).map((table) => table.name);

    expect(tables).toEqual([...Object.keys(TABLE_COLUMNS), 'day'].sort());
  });

  it.each(Object.entries(TABLE_COLUMNS))('has the modeled columns in %s', (table, columns) => {
    expect(columnsOf(table).sort()).toEqual([...COMMON_COLUMNS, ...columns].sort());
  });

  it('keys day by date, without a UUID id or soft delete', () => {
    expect(columnsOf('day').sort()).toEqual(['completed', 'date', 'updated_at']);
  });

  it('seeds the six default meal types in order', () => {
    const rows = db.raw
      .prepare('SELECT id, name FROM meal_type ORDER BY sort_order')
      .all() as { id: string; name: string }[];

    expect(rows.map((row) => row.name)).toEqual([
      'Breakfast',
      'Lunch',
      'Snack',
      'Dinner',
      'Supper',
      'Other',
    ]);
    expect(rows.map((row) => row.id)).toEqual(Object.values(DEFAULT_MEAL_TYPE_IDS));
  });

  it('seeds a single settings row with the default margin', () => {
    const rows = db.raw.prepare('SELECT * FROM settings').all();

    expect(rows).toEqual([
      expect.objectContaining({ id: SETTINGS_ID, margin_kcal: 100, theme: 'dark' }),
    ]);
  });

  it('rejects an invalid enumeration value', () => {
    expect(() =>
      insert(
        'food',
        withCommon('f1', {
          type: 'drink',
          name: 'Test',
          unit: 'g',
          kcal: 1,
          protein: 1,
          carbohydrate: 1,
          fat: 1,
        }),
      ),
    ).toThrow(/CHECK/);
  });

  it('rejects a boolean other than 0 or 1', () => {
    expect(() => insert('day', { date: '2026-12-16', updated_at: NOW, completed: 2 })).toThrow(
      /CHECK/,
    );
  });

  it('rejects a row pointing to a missing parent', () => {
    expect(() =>
      insert(
        'meal',
        withCommon('m1', { meal_type_id: 'missing', date: '2026-12-16', time: '12:00' }),
      ),
    ).toThrow(/FOREIGN KEY/);
  });

  it('allows only one live check per habit and date', () => {
    addHabit();
    insert('habit_check', check('k1'));

    expect(() => insert('habit_check', check('k2', { state: 'not_done' }))).toThrow(/UNIQUE/);
  });

  it('allows marking a day again after the mark was cleared', () => {
    addHabit();
    insert('habit_check', check('k1', { deleted_at: NOW }));
    insert('habit_check', check('k2'));

    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM habit_check').get()).toEqual({ n: 2 });
  });

  it('keeps stretching out of the workout types', () => {
    expect(() =>
      insert('workout', withCommon('t1', { name: 'Stretch', type: 'stretching' })),
    ).toThrow(/CHECK/);
  });

  it('accepts a stretching log without a duration', () => {
    insert('stretch_routine', withCommon('r1', { name: 'Morning' }));

    expect(() =>
      insert('stretch_log', withCommon('s1', { routine_id: 'r1', date: '2026-12-16' })),
    ).not.toThrow();
  });

  it('rejects an effort outside the three levels', () => {
    insert('workout', withCommon('t1', { name: 'Strength A', type: 'strength' }));

    expect(() =>
      insert(
        'workout_log',
        withCommon('l1', { workout_id: 't1', date: '2026-12-16', duration_min: 60, effort: 'max' }),
      ),
    ).toThrow(/CHECK/);
  });

  it('stores a measurement with only the weight', () => {
    insert('measurement', withCommon('w1', { date: '2026-12-16', weight: 80 }));

    expect(db.raw.prepare('SELECT waist, body_fat_reported FROM measurement').get()).toEqual({
      waist: null,
      body_fat_reported: null,
    });
  });
});
