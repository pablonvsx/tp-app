# tp

A personal Android app for diet, water, workouts, habits and body measurements. It works fully offline: there is no account and no server, and everything stays in a SQLite database on the phone.

Built with React Native and TypeScript.

## What it does

**Diet**
- Register your own foods and recipes, with calories and macros per base quantity
- Daily targets and reference meals in a meal plan, with the plan of each date kept in history
- Log meals with shortcuts: use the planned meal, repeat the previous one, saved meals, recent and favorite foods, and register a missing food on the spot
- Water with quick buttons, undo and a daily target

**Workouts and habits**
- Strength and cardio workouts, with pace for running and walking and speed for cycling
- Active calories per workout, reported or estimated from MET values, and added to the day's expenditure
- Stretching as its own area, with routines, calendar and history
- Month calendar showing strength and cardio days, and editable history
- Habits grouped by category, marked as done, not done or neutral, with a note per day
- Archived habits can be restored
- Current and longest streak, completion rate and a heat map

**Body**
- Weight and tape measurements, with written instructions and drawings
- BMI, basal metabolic rate and body fat percentage
- Trend charts, with a 7-day average for weight

**Today and Progress**
- Calorie balance against the estimated expenditure, and a summary of the last seven days
- A review of what was left open yesterday
- A new activity factor suggested from what was eaten and how the weight moved
- Weekly summary and charts by area

**Your data**
- Full backup to JSON, restored by merging with or replacing what is on the phone
- CSV export by area
- Local reminders, and light and dark themes

The calculations are estimates, not medical advice. Formulas and sources are in [docs/specification.md](docs/specification.md), "Calculation rules": Mifflin-St Jeor for basal metabolic rate and the US Navy method for body fat.

## Tech stack

- React Native with TypeScript in strict mode
- Expo SDK 58 and Expo Router
- expo-sqlite for storage
- expo-notifications for local reminders
- react-native-svg, with the chart scales and paths written in the project
- Jest

## Design decisions

- **Calculations are pure functions** in `src/domain`, with no React or SQLite, and tested on their own. Screens only show the results.
- **Calculated values are not stored.** Totals, BMI, streaks and balances are worked out from the records, so editing the past updates everything.
- **The database is versioned.** Migrations use `PRAGMA user_version`, and an applied migration is never edited.
- **Records are never erased.** Each one has a UUID, `updated_at` and `deleted_at`, so merging a backup neither duplicates records nor brings back deleted ones.
- **Repository tests run against a real SQLite** in memory, through the `node:sqlite` module of Node.

## Running it

Requirements: Node 22.13 or newer, and an Android phone with Expo Go for SDK 58. Development runs through Expo Go.

```bash
npm install
npx expo start   # scan the QR code with Expo Go
```

In Expo Go, local reminders work, and a warning about remote push notifications may show up: the app does not use them. Android may deliver a reminder a little late.

## Building an APK

No APK is published. To install the app on your own phone without Expo Go, build one with [EAS Build](https://docs.expo.dev/build-reference/apk/) using an Expo account:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

The first build asks to create the project in your account and to generate the signing key. Before building your own copy, change `android.package` in `app.json`.

The installed app is separate from Expo Go and starts empty: export a backup in one and import it in the other.

## Checks

```bash
npx tsc --noEmit
npx jest --runInBand
npm run lint
```

## Project structure

- `src/app`: screens (Expo Router)
- `src/components`: shared UI components
- `src/db`: SQLite repositories, versioned migrations and access to the phone's files and notifications
- `src/domain`: pure calculation functions
- `src/theme`: design tokens and themes
- `tests`: Jest tests, mirroring `src`
- `assets`: logo, icons and fonts

## Documentation

- [Feature specification](docs/specification.md): what the app does and the calculation rules
- [Screens](docs/screens.md): each screen and how it behaves
- [Architecture](docs/architecture.md): how the code is organized
- [Data model](docs/data-model.md): the database
- [Design tokens](docs/design-tokens.md): colors, typography, shape and logo

## License

The code is released under the [MIT License](LICENSE).

The fonts are not part of it: Space Grotesk and Inter are used under the SIL Open Font License 1.1, with the license texts in [assets/fonts](assets/fonts).
