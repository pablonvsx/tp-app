# tp: feature specification

What the app does and the rules behind its calculations. Related documents: [screens](screens.md), [data model](data-model.md), [architecture](architecture.md) and [design tokens](design-tokens.md).

## Overview

A personal Android app, built with React Native and TypeScript, that brings together diet, water, workouts, habits and body measurements. It is for a single user and works offline. The repository is public, as a portfolio piece.

## Principles

- **Fast logging:** the most common entry in each area should take less than 30 seconds.
- **Today first:** the home screen shows the current day and what is still missing.
- **Data on the device:** it can be exported and imported to switch phones.
- **Do not duplicate what another app already does well:** sets and reps stay in Hevy.
- **English everywhere:** code, comments, identifiers, UI text, README and docs are all in English.

## Feature table

| Feature | Description | How it works |
|---|---|---|
| **User profile** | Data about the user that feeds other parts of the app (BMI, body fat %, basal metabolic rate and calorie balance). | Entered when the profile is created: name, sex (used in the calculations), birth date, height, weight and goal (lose, maintain or gain weight). The user also chooses a daily activity level outside workouts (seated, standing or physical work). From it the app sets the activity factor (see Calculation rules), which can be adjusted by hand. BMR is calculated with Mifflin-St Jeor. The profile shows BMI, BMR, estimated expenditure without workouts and body fat %, always based on the most recent measurement. Filling it in can be skipped, and the calculations that depend on it stay unavailable until then. |
| **Measurements** | Weight and tape measurements taken by the user and logged in the app, forming the progress history. | Three ways to log, all with a date: weight only; basic measurements (weight, neck, chest, waist, abdomen and hip); and full measurements (basic plus arms, forearms, thighs and calves, right and left). Body fat % is calculated with the US Navy method (men: height, neck and abdomen; women: height, neck, waist and hip) and shown as an estimate, with the date of the entry used. The user can enter a more reliable value (bioimpedance, skinfolds or a lab exam), and the app keeps the source of each value (calculated or reported). Each measurement has clear instructions, preferably illustrated (see Measurement instructions). When logging, the previous value of each measurement is shown next to it. |
| **Diet** | Food and recipe registry, meal plan and meal logging with calorie and macro counting. | The user registers their own foods (name, unit of measure, base quantity, kcal, protein, carbohydrate, fat and, optionally, fiber), and the list starts empty. The unit of measure is always g or ml, with no household measures such as spoons. Nutrition values refer to the base quantity, which is 100 by default and can be changed by the user. **Recipes:** the user combines ingredients and enters the yield (final weight or volume of the preparation), and the app calculates the macros for the base quantity. A recipe does not use another recipe as an ingredient. A meal has a type (by default breakfast, lunch, snack, dinner, supper and other), date and time, items (foods or recipes) with quantity, and an optional note. The time is pre-filled with the current time and can be changed, and the type "other" logs anything eaten beyond the usual meals, with no reference meal in the plan. Meal types can be added, renamed, reordered and deleted; a type in use cannot be deleted, and "other" never is. The user can rate the quality of a meal as good (green), attention (yellow) or bad (red), and the rating appears in the diary. Each logged item keeps the macros of that moment. When editing a food or recipe, the app asks whether the change applies only from now on or also to past entries. The plan defines daily targets for kcal, macros and water, plus reference meals, shown next to what was eaten. The macro targets are tied to the calorie target (see Calculation rules). History keeps the plan in effect on each day. The diary has a single button to log a meal, and the type is chosen on the form. Before saving, the app shows the meal totals and how much will be left for the day. Shortcuts: use the planned meal (fills the meal with the plan's items so quantities can be adjusted; not available for the type "other"), repeat a previous meal, recent foods and favorites first in search, saved meals, and registering a missing food from the meal itself. |
| **Calorie balance** | Comparison between the day's intake and the estimated expenditure. | Estimated expenditure = BMR × activity factor + active calories of the day's workouts. The plan target does not change with workouts: they are never "eaten back". The day is classified as deficit, balanced (±100 kcal, adjustable) or surplus. Every day starts as incomplete, and the user marks it as complete once they have logged everything they consumed. Only complete days count toward averages and the factor adjustment. With enough data (at least 3 weeks, see Calculation rules), the app compares average intake with weight change, estimates the observed expenditure and suggests a new factor, which the user accepts, adjusts or ignores. |
| **Water** | Logging of daily water intake. | Quick buttons (+250 ml, +500 ml), a custom amount typed directly on the water card, logging of amount and time, tracking of the daily target and an option to undo the last tap. |
| **Workouts** | Simple control of workout frequency and energy. Sets, reps and loads stay in Hevy. | The user creates workouts with a name, type (strength or cardio), cardio mode in the case of cardio (running, walking or cycling) and an optional note. Tapping log opens a pop-up asking for the duration and, for cardio, the distance, with an optional perceived effort (light, moderate or vigorous), optional active calories (for example from a smartband, never the total of the day), an optional note and today's date pre-filled, which can be changed to log previous days. Without reported calories the app shows an estimate (see Calculation rules), written differently from a reported value. Running and walking show pace (min/km), and cycling shows average speed (km/h). Allows more than one workout per day and archiving workouts without losing history. The Workouts tab has a toggle between Workouts and Stretching; the Workouts side has the workout list, a month calendar with the days trained (with an icon for strength and another for cardio) and the editable history. |
| **Stretching** | Its own area, apart from workouts. | The user creates routines with a name and an optional note, and logs them with a date, an optional duration and an optional note. It has its own list, month calendar with the number of days stretched and editable history, in the Stretching side of the Workouts tab. Routines can be archived without losing history. It does not count as a workout and adds nothing to the expenditure. |
| **Habits** | User-defined habits, organized by category and checked daily. | Categories created by the user, with a name, a color and an optional icon (the available colors do not include green, red and gray, which are reserved for the check state). Each habit has a name, category, description and a "Why?" field, where the user records the reason for the habit to remember why it matters. On each day it is marked as **done (green)**, **not done (red)** or **neutral (gray)**, when it was not required, and accepts a note about that day. There is no configurable frequency and no quantity habits. A day with no mark stays empty, and the app reminds the user the next day. Neither neutral nor empty counts toward the completion rate, and neither breaks or extends the streak. Allows setting a reminder (time and days), and archiving without losing history; archived habits can be seen and restored in the Habits tab. The Habits tab lists the habits grouped by category, in groups that start closed when the app is started and open and close, with a category filter, and is where each habit is checked and annotated. The habit detail shows current and longest streak, percentage for the month, calendar (an empty day is only outlined) and notes. When a category is deleted, the app asks where to move its habits. |
| **Record editing** | Correcting and filling in previous days in every area. | Meals, water, measurements, workouts and habits can be created on past dates, edited and deleted. Totals, balance, streaks and charts are recalculated after each change. |
| **Home screen (Today)** | Summary of the day and of what is still missing, with logging shortcuts. | At the top, the "Recent phase" summary shows the 7 previous days (not the current one), and tapping it opens Progress. **Diet:** each day gets the color of the calorie balance relative to the user's estimated expenditure, not to the plan target (blue for deficit, green for balanced, orange for surplus, labeled "excess" on screen), and is only outlined if the day is incomplete, with a color legend; beside it shows how many of the period's meals were rated good out of the total rated (e.g. 14/20 good). **Workouts:** days with a workout and total workouts. **Stretching:** days stretched. **Habits:** done out of the day's total (neutrals excluded) and percentage for the period. Below, the screen shows remaining kcal and macros, calorie balance, water, the day's workouts and stretching, and a summary of the day's habits by category (done, not done and how many are left). Habits are only checked in the Habits tab, opened by tapping the summary. The "+" button logs a meal, workout, stretching, water, weight or measurements. Allows marking the day as complete. If the previous day was left with unchecked habits or an incomplete diet, the banner "Yesterday still has pending items" appears at the top, and the "Review" button opens a panel with only what is missing: open that date's habits in the Habits tab, see the meals or mark the day as complete. The banner disappears when everything is resolved and considers only the previous day and the habits that already existed on it. |
| **Progress tracking** | Summaries and charts for each area, with a combined view. | Periods of 7, 30 and 90 days or the whole history. **Diet:** intake versus plan, daily balance and days on target, with averages of complete days only. A day is on target when intake is within the plan target with the same margin as the balance (±100 kcal, adjustable). **Water:** intake per day and average. **Workouts:** frequency, types, time, distance, pace or speed and calendar. **Stretching:** days stretched and calendar. **Habits:** current and longest streak, completion rate by category and a heat map in green, red and gray. **Body:** weight (7-day moving average), measurements, BMI, body fat % and comparison between entries, with an option to overlay calorie balance on weight. The weekly summary brings together average kcal and balance, the count of meals by quality (good, attention and bad), workouts done, days stretched, the percentage of habits completed and the change in weight and waist. |
| **Notifications** | Local reminders, configurable and with the day's data. | Morning summary (targets), reminder of what is missing (one or more times, with items chosen by the user), day summary, measurement day and a reminder for each habit. The habit's "Why?" does not appear in the notification. The text is generated on the device when scheduling, and on Android the time may vary slightly. |
| **Settings and data** | Preferences and data portability, stored only on the device. | Meal types, margin for balance and target, notifications and theme (light, dark or system; dark at first). Export as JSON (full backup) or CSV per area. Import from JSON only, replacing or merging the data. A file that is not a backup of this app, or is in an older format, is refused with a message. English interface and metric units. |

## Navigation

The bottom bar has the tabs Today, Diet, Workouts, Habits and Body. Progress and Settings are in the Today screen menu, and the Profile is opened from the Body tab. Details are in [screens.md](screens.md).

## Calculation rules

Units: weight in kg, lengths in cm, age in years. A week runs from Sunday to Saturday.

- **Plan macros:** protein and carbohydrate count 4 kcal per gram and fat 9 kcal per gram, and together they never exceed the calorie target; calories may be left undistributed. With the calories filled in, each macro goes from 0 to the whole grams that fit in what the other two leave free (at most 1,000 g), and a higher value is cut to that maximum, without changing the others. If the calories are lowered below the macros, the macros are not changed on their own: the user lowers them or asks the app to reduce all three in the same proportion, and the plan cannot be saved until they fit. With the calories left blank, they are the energy of the macros, rounded up.
- **BMR (Mifflin-St Jeor):** 10 × weight + 6.25 × height − 5 × age + 5 for men, or − 161 for women ([MSD Manuals](https://msdmanuals.com/medical-calculators/MifflinStJeor.htm), from Mifflin et al., 1990).
- **Body fat %, men (US Navy):** 495 / (1.0324 − 0.19077 × log10(abdomen − neck) + 0.15456 × log10(height)) − 450.
- **Body fat %, women:** 495 / (1.29579 − 0.35004 × log10(waist + hip − neck) + 0.22100 × log10(height)) − 450. Formulas by Hodgdon and Beckett (1984) in the metric version ([original report, men](https://apps.dtic.mil/sti/pdfs/ADA143890.pdf); [transcription of the formulas](https://www.omnicalculator.com/health/navy-body-fat)).
- **BMI:** weight / height², with height in meters.
- **Estimated expenditure of a day:** BMR × activity factor + active calories of that day's workouts.
- **Initial activity factor:** the base of the daily activity level: seated 1.40, standing 1.55, physical 1.75. It covers the activity outside workouts. These are design choices, supported by the activity level ranges of [FAO/WHO/UNU](https://www.fao.org/4/Y5686E/y5686e07.htm) and kept low because they start from resting expenditure.
- **Active calories of a workout:** the value the user reported, when there is one. Otherwise (MET − 1) × weight in kg × hours, where the weight is the last one logged on or before the date of the workout. Without such a weight there is no estimate, and the app asks for one. Only the reported value and the effort are stored. Subtracting 1 MET leaves resting expenditure out, since BMR already counts it.
- **MET by effort** (without an effort, moderate is used). Values from the 2024 Adult Compendium of Physical Activities ([conditioning](https://pacompendium.com/conditioning-exercise/), [bicycling](https://pacompendium.com/bicycling/), [walking](https://pacompendium.com/walking/)), with the activity code:

  | Workout | Light | Moderate | Vigorous |
  |---|---|---|---|
  | Strength | 2.8 (02024) | 3.5 (02054) | 6.0 (02050) |
  | Cardio: running and cycling | 4.3 (01015) | 7.3 (02000) | 9.0 (01017, 02049) |
  | Cardio: walking | 2.8 (17152) | 3.8 (17190) | 4.8 (17200) |

  The values are from the Compendium, but **which entry stands for each level is a choice of this app**: the pages consulted do not map perceived effort to MET. Light strength uses light calisthenics, as there is no light weight training entry, and the 4.3 and 9.0 of cardio come from cycling and elliptical entries and are also used for running.
  - Test cases: 70 kg, strength, 60 min gives 175 kcal; 80 kg, running, 30 min gives 252 kcal.
- **Observed expenditure:** average intake of complete days − (daily weight change in kg × 7,700). The change is the slope of a linear regression over all weigh-ins in the period. The 7,700 kcal/kg value is an approximation that [overestimates the deficit in people with less body fat](https://pmc.ncbi.nlm.nih.gov/articles/PMC2376744).
- **New factor suggestion:**
  - Period: at least 21 days, using up to the last 42.
  - Requirements: at least 70% complete days (15 out of 21) and an average of 4 weigh-ins per week.
  - Workout average: the active calories of the workouts of the period divided by all its days.
  - Observed factor: (observed expenditure − workout average) / BMR, using the average weight of the period.
  - A suggestion is only made if the observed expenditure differs from the estimated one (BMR × factor + workout average) by 100 kcal or more.
  - New factor: current + half of the difference to the observed one, with a maximum change of 0.10.
  - After the user accepts, adjusts or ignores it, the next suggestion only appears 21 days later.
- **Limits of the suggestion:** weight fluctuates from one day to the next, and with 21 days of daily weigh-ins the simulated margin of error (95%, standard deviation of 0.5 kg, no correlation between days) is about ±270 kcal, versus ±100 kcal in 42 days. The deviation used follows [Hall and Chow (2011)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3127505). In addition, self-reported intake [tends to be below the real value](https://pubmed.ncbi.nlm.nih.gov/11348556/), so the adjusted factor also reflects how the user logs.
- **Balance:** intake − estimated expenditure. Between −margin and +margin is balanced; below, deficit; above, surplus.
- **Habit streak:** days marked as done with no "not done" between them.
- **Completion rate:** done / (done + not done).
- **Test case:** a man with height 175, neck 38 and abdomen 85 gives 16.9% body fat.

## Measurement instructions

**General rules:** measure in the morning, fasting and after urinating, with the tape on the skin, without squeezing. Measure twice and, if the difference is more than 1 cm, take a third and use the average of the two closest. Arms, forearms, thighs and calves are measured on both sides.

| Measurement | Instruction | Reference |
|---|---|---|
| Weight | Same scale, on a firm floor, with little clothing. | Project standardization rule |
| Neck | Just below the Adam's apple, with the tape perpendicular to the neck, looking straight ahead. | [Callaway et al.](https://sleepcohort.wisc.edu/wp-content/uploads/sites/1452/2021/02/Procedure-Descriptions-1.pdf) |
| Chest | At nipple level, passing across the back by the lower tip of the shoulder blades, without inflating or emptying the chest fully. | Callaway et al. |
| Waist | At the narrowest part of the torso, at the end of a normal exhalation. | Callaway et al. |
| Abdomen | At navel level, with the tape parallel to the floor, belly relaxed, while breathing out. | [US Navy guide](https://www.mynavyhr.navy.mil/Portals/55/Support/Culture%20Resilience/Physical/Guide-4%20Body%20Composition%20Assessment.pdf) |
| Hip | Feet together, at the most prominent point of the buttocks. | Callaway et al. |
| Arm | Relaxed and not flexed, midway between the top of the shoulder and the tip of the elbow. | [NHANES](https://stacks.cdc.gov/view/cdc/50333/cdc_50333_DS1.pdf) |
| Forearm | At the thickest part, with the arm hanging slightly away from the body and the palm facing forward. | [ExRx](https://exrx.net/Testing/Circumferences) |
| Thigh | At the midpoint between the groin and the knee, with weight on the other leg and the measured leg slightly forward, lightly bent. | NHANES |
| Calf | Seated, moving the tape until the largest circumference is found. | NHANES |

The illustrations will be original drawings, without reusing figures from the manuals.

## Out of scope

- Accounts, login, cloud sync and multi-user use.
- iOS and Apple store publishing.
- Logging of sets, reps and loads.
- Progress photos.
- Social features.
- Integrations with Google Fit, Apple Health, watches and scales.
- Ready-made food database, barcode scanning and AI suggestions.
