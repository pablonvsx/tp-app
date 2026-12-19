# tp: data model

The local SQLite database. The migrations in `src/db/migrations` are the source of truth; the diagrams below leave out indexes and constraints. See also the [specification](specification.md) and the [architecture](architecture.md).

## Model rules

- **Columns common to all tables** (omitted from the diagrams): `id` of type UUID, `updated_at` and `deleted_at`. They support merging on import without duplicating records or resurrecting deleted ones. The exception is `DAY`, identified by its date, which has `updated_at` and no `id` or `deleted_at`.
- **A recipe is a type of food**, and a recipe does not use another recipe as an ingredient.
- **Default meal types:** breakfast, lunch, snack, dinner, supper and other. They can be changed by the user, except that "other" always exists.
- **The meal item copies the nutrition values.** Editing a food only changes past records if the user chooses so.
- **Calculated values are not stored:** totals, BMI, BMR, streaks and calculated body fat %.
- **The plan and the activity factor have an effective date.** The balance of a past day uses what was in effect on that date.
- **`DAY` without a row means an incomplete day.**
- **`HABIT_CHECK` is unique per habit and date among live rows** (a partial unique index on rows with `deleted_at` empty). Clearing a mark is a soft delete, and marking the day again adds a new row. Without a live row, the day is empty.
- **Body fat %:** if `body_fat_reported` is empty, the app calculates it with the US Navy method.
- **Weight is not stored in `PROFILE`.** The weight entered on first use becomes the first row of `MEASUREMENT`.
- **The database file is `tp-v2.db`.** Migration 001 creates the schema, and every change after it is a new migration.
- **`WORKOUT_LOG.active_kcal`** holds only the value the user reported, and `effort` the perceived effort. Both are optional.
- **Stretching** has its own routines and logs (`STRETCH_ROUTINE`, `STRETCH_LOG`). It is not a workout type. The duration of a stretching log is optional.
- **`NOTIFICATION` has one row per time.** The "what is missing" reminder with two times generates two rows. Each habit's reminder lives in `HABIT` itself. `type` is `morning_summary`, `missing`, `day_summary` or `measurement`; `days` holds weekdays as in `HABIT.reminder_days`; `items`, only for `missing`, is a comma separated list of `kcal`, `protein`, `carbohydrate`, `fat` and `water`. Merging a backup keeps one live row per type and time.
- **Archiving does not delete:** archived foods, workouts, stretching routines and habits leave the lists and remain in the history.
- **`HABIT.created_on`** avoids asking for checks on days before the habit was created.
- **`HABIT.reminder_days`** stores the weekdays of the reminder as comma separated numbers, 0 for Sunday to 6 for Saturday (for example `1,3,5`), and `reminder_time` as HH:MM. Both are empty when the habit has no reminder. **`HABIT_CATEGORY.color`** stores the name of a category color token (for example `categorySky`) and `icon` the name of a Material Symbol from a fixed list.
- **`SETTINGS.suggestion_answered_on`** stores when the user accepted or ignored the last factor suggestion.
- **`SETTINGS.first_use_dismissed_on`** stores when the user chose "Skip for now" on the first use screen, so it is not shown again.

## Naming conventions

- Tables in `snake_case` singular, columns in `snake_case`.
- Booleans are stored as 0 or 1 in SQLite.
- Enumerations use lowercase English values: `food` or `recipe`; `g` or `ml`; meal quality `good`, `attention` or `bad`; habit state `done`, `not_done` or `neutral`; workout type `strength` or `cardio`; perceived effort `light`, `moderate` or `vigorous`; cardio mode `running`, `walking` or `cycling`; sex `male` or `female`; goal `lose`, `maintain` or `gain`; daily activity level `seated`, `standing` or `physical`; reported body fat source `bioimpedance`, `skinfolds`, `lab_exam` or `other`; activity factor source `routine`, `manual` or `suggestion`; theme `light`, `dark` or `system`.

## Diet

```mermaid
erDiagram
    direction LR
    FOOD ||--o{ RECIPE_INGREDIENT : "made of"
    FOOD ||--o{ RECIPE_INGREDIENT : "used in"
    MEAL_TYPE ||--o{ MEAL : "classifies"
    MEAL ||--|{ MEAL_ITEM : "contains"
    FOOD ||--o{ MEAL_ITEM : "logged in"
    DAY |o..o{ MEAL : "gathers"
    PLAN ||--o{ PLAN_ITEM : "defines"
    MEAL_TYPE ||--o{ PLAN_ITEM : "groups"
    FOOD ||--o{ PLAN_ITEM : "planned in"
    SAVED_MEAL ||--|{ SAVED_MEAL_ITEM : "contains"
    FOOD ||--o{ SAVED_MEAL_ITEM : "makes up"

    FOOD {
        string id PK
        string type "food or recipe"
        string name
        string unit "g or ml"
        float base_quantity "default 100, editable"
        float kcal
        float protein
        float carbohydrate
        float fat
        float fiber "optional"
        float yield "recipe only: final weight or volume"
        bool favorite
        bool archived
    }
    RECIPE_INGREDIENT {
        string id PK
        string recipe_id FK
        string ingredient_id FK
        float quantity
    }
    MEAL_TYPE {
        string id PK
        string name
        int sort_order
    }
    MEAL {
        string id PK
        string meal_type_id FK
        date date
        time time
        string note
        string quality "optional: good, attention or bad"
    }
    MEAL_ITEM {
        string id PK
        string meal_id FK
        string food_id FK
        float quantity
        float base_quantity "copy"
        float kcal "copy"
        float protein "copy"
        float carbohydrate "copy"
        float fat "copy"
        float fiber "copy"
    }
    DAY {
        date date PK
        bool completed
    }
    PLAN {
        string id PK
        date effective_from
        float kcal
        float protein
        float carbohydrate
        float fat
        int water_ml
    }
    PLAN_ITEM {
        string id PK
        string plan_id FK
        string meal_type_id FK
        string food_id FK
        float quantity
    }
    SAVED_MEAL {
        string id PK
        string name
    }
    SAVED_MEAL_ITEM {
        string id PK
        string saved_meal_id FK
        string food_id FK
        float quantity
    }
```

## Body, routine and system

```mermaid
erDiagram
    direction LR
    WORKOUT ||--o{ WORKOUT_LOG : "done on"
    STRETCH_ROUTINE ||--o{ STRETCH_LOG : "done on"
    HABIT_CATEGORY ||--o{ HABIT : "groups"
    HABIT ||--o{ HABIT_CHECK : "checked on"

    PROFILE {
        string id PK
        string name
        string sex
        date birth_date
        float height_cm
        string goal
        string daily_activity_level
    }
    ACTIVITY_FACTOR {
        string id PK
        date effective_from
        float value
        string source "routine, manual or suggestion"
    }
    MEASUREMENT {
        string id PK
        date date
        float weight
        float neck "optional"
        float chest "optional"
        float waist "optional"
        float abdomen "optional"
        float hip "optional"
        float arm_right "optional"
        float arm_left "optional"
        float forearm_right "optional"
        float forearm_left "optional"
        float thigh_right "optional"
        float thigh_left "optional"
        float calf_right "optional"
        float calf_left "optional"
        float body_fat_reported "optional"
        string body_fat_source "optional"
    }
    WATER_LOG {
        string id PK
        date date
        time time
        int ml
    }
    WORKOUT {
        string id PK
        string name
        string type
        string cardio_mode "optional"
        string note
        bool archived
    }
    WORKOUT_LOG {
        string id PK
        string workout_id FK
        date date
        int duration_min
        float distance_km "optional"
        string note
        float active_kcal "optional: reported only"
        string effort "optional: light, moderate or vigorous"
    }
    STRETCH_ROUTINE {
        string id PK
        string name
        string note
        bool archived
    }
    STRETCH_LOG {
        string id PK
        string routine_id FK
        date date
        int duration_min "optional"
        string note
    }
    HABIT_CATEGORY {
        string id PK
        string name
        string color
        string icon "optional"
    }
    HABIT {
        string id PK
        string category_id FK
        string name
        string description
        string why "the reason for the habit"
        time reminder_time "optional"
        string reminder_days "optional"
        date created_on
        bool archived
    }
    HABIT_CHECK {
        string id PK
        string habit_id FK
        date date
        string state "done, not_done or neutral"
        string comment "optional"
    }
    NOTIFICATION {
        string id PK
        string type
        time time
        string days
        string items
        bool enabled
    }
    SETTINGS {
        string id PK
        int margin_kcal
        string theme
        date suggestion_answered_on "optional"
        date first_use_dismissed_on "optional"
    }
```
