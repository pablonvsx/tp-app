# tp: architecture

How the code is organized. What the app does is in [specification.md](specification.md), the screens in [screens.md](screens.md), the tables in [data-model.md](data-model.md) and the visual identity in [design-tokens.md](design-tokens.md).

## Stack

React Native with TypeScript in strict mode, on Expo SDK 58. Android only, fully offline: there is no server and no account.

Development runs through **Expo Go**, so only libraries included in it can be used. An APK for installing without Expo Go is built with EAS Build (`eas.json`, `preview` profile).

## Folders

| Folder | Content |
|---|---|
| `src/app` | Screens and navigation (Expo Router: each file is a route) |
| `src/components` | Shared UI: forms, cards, pop-ups, calendar and charts |
| `src/db` | SQLite: migrations, repositories, screen loaders and access to the phone (files, notifications) |
| `src/domain` | Pure functions: calculations, validation, formatting, backup and CSV. No React and no SQLite |
| `src/theme` | Color, spacing and font tokens, and the light and dark themes |
| `tests` | Jest tests, mirroring `src`, with helpers in `tests/support` |
| `assets` | Logo, icons and fonts |

## How data flows

1. A **screen** loads what it needs with `useScreenQuery`, which runs again when the screen gains focus and when the app comes back.
2. **Repositories** (`src/db/repositories`) are the only code with SQL. They take a `DbContext` with the database, the id generator and the clock, which is what lets the tests run them.
3. **Domain functions** turn the records into what is shown. Totals, BMI, BMR, streaks, balances and estimated calories are never stored, so editing the past updates everything.
4. Screens that gather many areas have their own loader (`today-data.ts`, `progress-data.ts`, `meal-day.ts`).

Forms validate with the functions in `src/domain` before saving.

## Database

- The file is `tp-v2.db`, opened by `SQLiteProvider` in the root layout.
- Migrations live in `src/db/migrations` and are applied in order, each in its own transaction, with the version in `PRAGMA user_version`. **An applied migration is never edited:** a change to the schema is a new migration.
- Every table has a UUID `id`, `updated_at` and `deleted_at`, except `day`, which is identified by its date. Deleting marks `deleted_at`; rows are not removed.
- Multi-step writes run in one transaction.
- The default meal types and the settings row have fixed ids, so they match across phones when merging a backup.

## Backup and CSV

- The **JSON backup** holds every table with the database's own column names, deleted rows included, in a versioned format (`format_version` 2). It can be imported by merging or replacing; merging keeps the newest version of each record and never brings back a deleted one. A file from a newer database than the app's is refused.
- A new table must be added to `src/domain/backup-tables.ts`, in an order where referenced rows come first.
- The **CSV export** writes one area at a time, with English snake_case columns. It is not imported back.

## Notifications

Only local ones. `src/domain/notifications.ts` decides what to schedule and with which text, and `src/db/notification-device.ts` carries it out. The text is fixed when scheduled, so reminders are scheduled again when the app opens, comes back or leaves. Those that depend on the day's data carry figures only for that day and a general text for the following 13.

## Theme

The choice (light, dark or system) is stored in the database. Screens read colors through `useTheme()` and never hardcode them.

## Libraries

| Library | Used for |
|---|---|
| `expo-router` | Navigation |
| `expo-sqlite` | Database |
| `expo-crypto` | UUIDs |
| `expo-notifications` | Local reminders |
| `expo-file-system`, `expo-sharing` | Backup and CSV files |
| `expo-font` | Space Grotesk and Inter from `assets/fonts` |
| `expo-symbols` | Icons (Material Symbols) |
| `@react-native-community/datetimepicker` | Date and time fields |
| `react-native-svg` | Charts and measurement drawings |
| `react-native-gesture-handler` | Sliders of the plan macros |
| `expo-splash-screen`, `expo-image`, `react-native-reanimated` | Launch screen |

Charts, calendars, forms, validation, dates and state are written in the project, without extra libraries.

## Tests

Jest, run with `npx jest --runInBand`.

- Domain functions are tested on their own.
- Repositories, migrations and loaders run against a real SQLite in memory, through the `node:sqlite` module of Node.
- The theme tests check the tokens and the contrast of the colors.

Screens have no automated tests: they are checked on the phone.
