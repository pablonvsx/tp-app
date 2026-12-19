import type { Migration } from '../migrate';

// Fixed ids so the same default rows match across devices when merging a backup.
export const DEFAULT_MEAL_TYPE_IDS = {
  breakfast: '00000000-0000-4000-8000-000000000001',
  lunch: '00000000-0000-4000-8000-000000000002',
  snack: '00000000-0000-4000-8000-000000000003',
  dinner: '00000000-0000-4000-8000-000000000004',
  supper: '00000000-0000-4000-8000-000000000005',
  other: '00000000-0000-4000-8000-000000000006',
} as const;

export const SETTINGS_ID = '00000000-0000-4000-8000-000000000101';

const SEED_UPDATED_AT = '2026-12-16T00:00:00.000Z';

// Columns common to every table except day (docs/data-model.md, "Model rules").
const COMMON = `id TEXT PRIMARY KEY NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT`;

// Booleans are stored as 0 or 1.
const bool = (column: string) =>
  `${column} INTEGER NOT NULL DEFAULT 0 CHECK (${column} IN (0, 1))`;

const sql = `
CREATE TABLE food (
    ${COMMON},
    type TEXT NOT NULL CHECK (type IN ('food', 'recipe')),
    name TEXT NOT NULL,
    unit TEXT NOT NULL CHECK (unit IN ('g', 'ml')),
    base_quantity REAL NOT NULL DEFAULT 100,
    kcal REAL NOT NULL,
    protein REAL NOT NULL,
    carbohydrate REAL NOT NULL,
    fat REAL NOT NULL,
    fiber REAL,
    yield REAL,
    ${bool('favorite')},
    ${bool('archived')}
);

CREATE TABLE recipe_ingredient (
    ${COMMON},
    recipe_id TEXT NOT NULL REFERENCES food (id),
    ingredient_id TEXT NOT NULL REFERENCES food (id),
    quantity REAL NOT NULL
);
CREATE INDEX idx_recipe_ingredient_recipe ON recipe_ingredient (recipe_id);
CREATE INDEX idx_recipe_ingredient_ingredient ON recipe_ingredient (ingredient_id);

CREATE TABLE meal_type (
    ${COMMON},
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL
);

CREATE TABLE meal (
    ${COMMON},
    meal_type_id TEXT NOT NULL REFERENCES meal_type (id),
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    note TEXT,
    quality TEXT CHECK (quality IS NULL OR quality IN ('good', 'attention', 'bad'))
);
CREATE INDEX idx_meal_date ON meal (date);
CREATE INDEX idx_meal_meal_type ON meal (meal_type_id);

CREATE TABLE meal_item (
    ${COMMON},
    meal_id TEXT NOT NULL REFERENCES meal (id),
    food_id TEXT NOT NULL REFERENCES food (id),
    quantity REAL NOT NULL,
    base_quantity REAL NOT NULL,
    kcal REAL NOT NULL,
    protein REAL NOT NULL,
    carbohydrate REAL NOT NULL,
    fat REAL NOT NULL,
    fiber REAL
);
CREATE INDEX idx_meal_item_meal ON meal_item (meal_id);
CREATE INDEX idx_meal_item_food ON meal_item (food_id);

-- The date identifies the row. A day without a row is an incomplete day.
CREATE TABLE day (
    date TEXT PRIMARY KEY NOT NULL,
    updated_at TEXT NOT NULL,
    ${bool('completed')}
);

CREATE TABLE plan (
    ${COMMON},
    effective_from TEXT NOT NULL,
    kcal REAL NOT NULL,
    protein REAL NOT NULL,
    carbohydrate REAL NOT NULL,
    fat REAL NOT NULL,
    water_ml INTEGER NOT NULL
);
CREATE INDEX idx_plan_effective_from ON plan (effective_from);

CREATE TABLE plan_item (
    ${COMMON},
    plan_id TEXT NOT NULL REFERENCES plan (id),
    meal_type_id TEXT NOT NULL REFERENCES meal_type (id),
    food_id TEXT NOT NULL REFERENCES food (id),
    quantity REAL NOT NULL
);
CREATE INDEX idx_plan_item_plan ON plan_item (plan_id);
CREATE INDEX idx_plan_item_meal_type ON plan_item (meal_type_id);
CREATE INDEX idx_plan_item_food ON plan_item (food_id);

CREATE TABLE saved_meal (
    ${COMMON},
    name TEXT NOT NULL
);

CREATE TABLE saved_meal_item (
    ${COMMON},
    saved_meal_id TEXT NOT NULL REFERENCES saved_meal (id),
    food_id TEXT NOT NULL REFERENCES food (id),
    quantity REAL NOT NULL
);
CREATE INDEX idx_saved_meal_item_saved_meal ON saved_meal_item (saved_meal_id);
CREATE INDEX idx_saved_meal_item_food ON saved_meal_item (food_id);

-- Single row, created on first use. Weight lives in measurement, not here.
CREATE TABLE profile (
    ${COMMON},
    name TEXT NOT NULL,
    sex TEXT NOT NULL CHECK (sex IN ('male', 'female')),
    birth_date TEXT NOT NULL,
    height_cm REAL NOT NULL,
    goal TEXT NOT NULL CHECK (goal IN ('lose', 'maintain', 'gain')),
    daily_activity_level TEXT NOT NULL CHECK (daily_activity_level IN ('seated', 'standing', 'physical'))
);

CREATE TABLE activity_factor (
    ${COMMON},
    effective_from TEXT NOT NULL,
    value REAL NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('routine', 'manual', 'suggestion'))
);
CREATE INDEX idx_activity_factor_effective_from ON activity_factor (effective_from);

CREATE TABLE measurement (
    ${COMMON},
    date TEXT NOT NULL,
    weight REAL NOT NULL,
    neck REAL,
    chest REAL,
    waist REAL,
    abdomen REAL,
    hip REAL,
    arm_right REAL,
    arm_left REAL,
    forearm_right REAL,
    forearm_left REAL,
    thigh_right REAL,
    thigh_left REAL,
    calf_right REAL,
    calf_left REAL,
    body_fat_reported REAL,
    body_fat_source TEXT
);
CREATE INDEX idx_measurement_date ON measurement (date);

CREATE TABLE water_log (
    ${COMMON},
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    ml INTEGER NOT NULL
);
CREATE INDEX idx_water_log_date ON water_log (date);

CREATE TABLE workout (
    ${COMMON},
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('strength', 'cardio')),
    cardio_mode TEXT CHECK (cardio_mode IS NULL OR cardio_mode IN ('running', 'walking', 'cycling')),
    note TEXT,
    ${bool('archived')}
);

CREATE TABLE workout_log (
    ${COMMON},
    workout_id TEXT NOT NULL REFERENCES workout (id),
    date TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    distance_km REAL,
    note TEXT,
    -- Only what the user reported. The estimate is calculated, never stored.
    active_kcal REAL,
    effort TEXT CHECK (effort IS NULL OR effort IN ('light', 'moderate', 'vigorous'))
);
CREATE INDEX idx_workout_log_date ON workout_log (date);
CREATE INDEX idx_workout_log_workout ON workout_log (workout_id);

CREATE TABLE stretch_routine (
    ${COMMON},
    name TEXT NOT NULL,
    note TEXT,
    ${bool('archived')}
);

CREATE TABLE stretch_log (
    ${COMMON},
    routine_id TEXT NOT NULL REFERENCES stretch_routine (id),
    date TEXT NOT NULL,
    duration_min INTEGER,
    note TEXT
);
CREATE INDEX idx_stretch_log_date ON stretch_log (date);
CREATE INDEX idx_stretch_log_routine ON stretch_log (routine_id);

-- color holds a category color token name from the theme (for example categoryViolet).
CREATE TABLE habit_category (
    ${COMMON},
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    icon TEXT
);

CREATE TABLE habit (
    ${COMMON},
    category_id TEXT NOT NULL REFERENCES habit_category (id),
    name TEXT NOT NULL,
    description TEXT,
    why TEXT,
    reminder_time TEXT,
    reminder_days TEXT,
    created_on TEXT NOT NULL,
    ${bool('archived')}
);
CREATE INDEX idx_habit_category ON habit (category_id);

CREATE TABLE habit_check (
    ${COMMON},
    habit_id TEXT NOT NULL REFERENCES habit (id),
    date TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('done', 'not_done', 'neutral')),
    comment TEXT
);
CREATE INDEX idx_habit_check_date ON habit_check (date);
-- One mark per habit and day among live rows: clearing a mark is a soft delete.
CREATE UNIQUE INDEX idx_habit_check_live ON habit_check (habit_id, date) WHERE deleted_at IS NULL;

CREATE TABLE notification (
    ${COMMON},
    type TEXT NOT NULL,
    time TEXT NOT NULL,
    days TEXT NOT NULL,
    items TEXT,
    ${bool('enabled')}
);

-- Single row.
CREATE TABLE settings (
    ${COMMON},
    margin_kcal INTEGER NOT NULL DEFAULT 100,
    theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('light', 'dark', 'system')),
    suggestion_answered_on TEXT,
    first_use_dismissed_on TEXT
);

INSERT INTO meal_type (id, updated_at, name, sort_order) VALUES
    ('${DEFAULT_MEAL_TYPE_IDS.breakfast}', '${SEED_UPDATED_AT}', 'Breakfast', 1),
    ('${DEFAULT_MEAL_TYPE_IDS.lunch}', '${SEED_UPDATED_AT}', 'Lunch', 2),
    ('${DEFAULT_MEAL_TYPE_IDS.snack}', '${SEED_UPDATED_AT}', 'Snack', 3),
    ('${DEFAULT_MEAL_TYPE_IDS.dinner}', '${SEED_UPDATED_AT}', 'Dinner', 4),
    ('${DEFAULT_MEAL_TYPE_IDS.supper}', '${SEED_UPDATED_AT}', 'Supper', 5),
    ('${DEFAULT_MEAL_TYPE_IDS.other}', '${SEED_UPDATED_AT}', 'Other', 6);

INSERT INTO settings (id, updated_at, margin_kcal, theme)
    VALUES ('${SETTINGS_ID}', '${SEED_UPDATED_AT}', 100, 'dark');
`;

export const initialSchema: Migration = {
  version: 1,
  name: '001-initial-schema',
  sql,
};
