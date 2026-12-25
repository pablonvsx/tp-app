# tp: screens

What each screen shows and how it behaves. The text sketches define content and organization, not visual identity (see [design-tokens.md](design-tokens.md)); behavior rules and formulas are in [specification.md](specification.md). The values shown are fictional.

Legend: `[button]`, `(chip)`, `(*selected chip)`, `___` input field.

## Conventions

- Weeks start on Sunday everywhere: the month calendars, the weekly summary and the date picker.
- The field being typed in stays above the keyboard, on screens and pop-ups, and the bottom bar hides while the keyboard is open.
- Quick logging opens a pop-up over the screen. A tap outside it, or the back button, closes it without saving.
- Day navigators stop at today, and month navigators at the current month.

## Navigation

```mermaid
flowchart LR
    firstUse["First use"] --> today["Today"]
    today --> diet["Diet"]
    today --> workouts["Workouts"]
    today --> habits["Habits"]
    today --> body["Body"]
    today -->|"menu"| progress["Progress"]
    today -->|"menu"| settings["Settings"]
    today -->|"+ button"| add["Log: meal, workout, stretching, water, weight"]
    today -->|"Recent phase"| progress
    today -->|"habit summary"| habits
    today -->|"Review"| review["Previous day panel"]
    review --> habits
    review --> diet
    diet --> foods["Foods"]
    foods --> food["Food"]
    foods --> recipe["Recipe"]
    foods --> saved["Saved meals"]
    diet --> plan["Meal plan"]
    plan --> types["Meal types"]
    diet --> meal["Log or edit meal"]
    diet --> water["Water"]
    workouts --> workout["Create or edit workout"]
    workouts --> popup["Workout log pop-up"]
    workouts --> routine["Create or edit stretching routine"]
    workouts --> stretchPopup["Stretching log pop-up"]
    habits --> detail["Habit detail"]
    detail --> habit["Create or edit habit"]
    habits --> categories["Categories"]
    habits --> note["Day note"]
    body --> profile["Profile"]
    body --> measurements["Log measurements"]
    body --> compare["Compare entries"]
    settings --> notifications["Notifications"]
    settings --> types
```

Bottom bar on every tab: `Today | Diet | Workouts | Habits | Body`.

## First use

```
Let's get started
Without this data, the calculations stay unavailable.
Name ___   (Male)(Female)
Birth date ___   Height ___   Weight ___
Daily activity, outside workouts (Seated)(Standing)(Physical)
Goal (Lose)(Maintain)(Gain)
[Save and start]   [Skip for now]
```

The weight becomes the first measurement. "Skip for now" is remembered, so the screen does not come back.

## Today

```
Today                                            [menu]
Sun, Dec 13
[ Yesterday still has pending items          Review ]
+ Recent phase    S  M  T  W  T  F  S ----------------+
| Diet            balance color per day    14/20 good  |
| Workouts        .  ok .  ok .  ok .     3 workouts   |
| Stretching      ok .  .  ok .  .  .          2 days  |
| Habits          3/4 4/5 5/5 3/5 4/5 5/5 3/5    79%   |
|        Diet: blue deficit, green balanced,           |
|        orange excess, outline incomplete             |
+------------------------------------------------------+
| Diet      740 kcal left             1,460 of 2,200   |
|           Protein 68 g · Carbs 80 g · Fat 22 g       |
|           Partial balance: deficit of 940 kcal       |
| Water     1,500 of 3,000 ml      [+250 ml] [+500 ml] |
|           Custom amount ___ ml [Add]  [Undo] [History]|
| Workouts  Strength A, 55 min, ≈175 kcal      [Log]   |
| Stretching  Morning, 10 min                  [Log]   |
| Habits                                    2 left     |
|   Health 2 left · Study 1 done · Home 1 not done     |
[ Mark day as complete ]                         [ + ]
```

- **Order:** date, the banner about yesterday (when there is something pending), the activity factor suggestion (when there is one), Recent phase, Diet, Water, Workouts, Stretching, Habits, "Mark day as complete" and the floating "+" button. The menu button in the header has Progress and Settings.
- **Recent phase:** the seven days before today, one column per day. Diet is a dot in the balance color, filled when the day is complete and outlined when it is not; a day with no data has a neutral outline. Habits show done out of asked (neutral ones left out), and the percentage adds up the whole period. Tapping the card opens Progress.
- **Diet card:** without a plan it shows what was eaten and "Set up your plan". Without a profile, weight or activity factor the balance is not shown.
- **Habits card:** per category, how many are left or, once all are marked, how they were marked. Tapping it opens the Habits tab.

### "+" button

```
Log
[Meal]
[Workout]
[Stretching]
[Water]
[Weight or measurements]
[Cancel]
```

### Activity factor suggestion

A card with the period analyzed, the observed and the estimated expenditure (saying how much of them is workouts) and the change proposed, with [Accept], [Adjust] and [Ignore].

### Review the previous day

```
Yesterday, Sat, Dec 12
Habits                  2 habits unchecked
[Open yesterday's habits]
Diet                    Incomplete day
[See meals] [Mark complete]
[Close]
```

It shows only what is pending. The diet is asked about only after at least one meal has been logged, so a new user is not asked on the first day.

## Diet

### Food diary

```
Diet                                    [Foods] [Plan]
[<]            Today, Dec 13                       [>]
1,460 of 2,200 kcal                           740 left
P 82/150 g · C 160/240 g · F 48/70 g
[+ Log meal]
Water
Breakfast                                     Plan 420
  07:30 · 420 kcal                                Good
  Oats 40g, Milk 200ml
Dinner                                        Plan 660
  Nothing logged yet.
[ Mark day as complete ]
```

A single "+ Log meal" button opens the meal form, where the type is chosen. A meal type only shows on the diary when something was logged or planned for it. Tapping a meal edits it.

### Log and edit meal

```
(Breakfast)(*Lunch)(Snack)(Dinner)(Supper)(Other)
[Edit meal types]
Date ___      Time ___
[Use planned meal] [Repeat previous]
In this meal
  Rice        quantity ___ g      195 kcal    [Remove]
  [Add item]   [Add a saved meal]
Total         kcal, P C F
              After saving, 390 kcal left
Quality (Good)(Attention)(Bad)
Note ___
[Save meal]   (when editing: [Save changes] [Delete meal])

Choose a food                 (opened by "Add item")
Search ___  (All)(Recent)(Favorites)(Recipes)
[+ New food]
Rice, cooked        100 g · kcal · P C F
```

- "Use planned meal" is available when the plan has items for the chosen type. "Repeat previous" copies the last earlier meal of that type.
- A saved meal adds its foods; a food already in the meal has the quantities added up.
- "+ New food" opens a pop-up with the food form, for something not registered yet. The name starts with what was typed in the search. Saving registers the food and adds it to the meal, without losing what was already filled in.

### Foods, food and recipe

```
Foods                              New food                New recipe
[New food] [New recipe]            Name ___                Name ___
[Saved meals]                      Unit (g)(ml)            Ingredients: item, qty, kcal
Search ___                         Base quantity ___       [Add ingredient]
(All)(Favorites)(Recipes)          Calories ___            Yield (weight or volume) ___
(Archived)                         Protein, carbs, fat     Unit (g)(ml)  Base ___
Name                     [star]    Fiber (optional)        Calculated for the base: kcal, P C F
  100 g · kcal · P C F             Favorite                Favorite
                                   [Save food]             [Save recipe]
```

The star marks a favorite. Editing a food or recipe uses the same form, with "Archive" (or "Restore") at the bottom. When the item is already in logged meals, saving asks:

```
Apply to which entries?
[Only from now on]
[Also to past entries]   recalculates previous totals
[Cancel]
```

### Meal plan

```
Meal plan                        In effect since Sun, Dec 13
Daily targets: Calories, Water
  Protein        ___ g                          max 152 g
  [=========o---]
  Carbohydrate, Fat            same: field and slider
  10 kcal left to distribute
Reference meals                            [Edit meal types]
  Breakfast     2 items · 272 kcal                   [Edit]
  Lunch         No items                              [Add]
Reference meals total                  2,120 of 2,200 kcal
Previous days keep the plan that was in effect on them.
[Save as new plan]
```

Each macro has a field and a slider limited to what fits in the calories. Without valid calories there are no sliders and the line shows "X kcal from macros". When the macros exceed the calories, the line shows the excess and a "Fit macros to calories" button appears.

"Add" or "Edit" opens the items of a meal inline, each with a quantity and its energy. "Other" has no reference meal.

### Water

```
[<]   Today, Dec 13   [>]
Water card                 total, target, +250, +500, undo
Log an amount              Amount ___ ml   Date ___   Time ___   [Add]
History                    time · amount, tap to edit
Editing an entry           [Save changes] [Delete entry] [Cancel]
```

The water card also appears on Today and on the diary, where it also takes a custom amount:

```
Water
750 of 3,000 ml              2,250 left
[   +250 ml   ] [   +500 ml   ]
[ Custom amount      ml ] [ Add ]
[    Undo     ] [   History   ]
```

"Add" logs the typed amount (10 to 5,000 ml) on the day shown, at the current time, and "History" opens the screen above.

### Meal types

```
The order here is the order of the diary and the meal list.
Breakfast                                   [up] [down]
[Rename] [Delete]
...
New meal type    Name ___    [Add]
```

A type used by logged meals or by the plan cannot be deleted, and "Other" is never deleted.

### Saved meals

A saved meal is a set of foods eaten together. The list shows each one with its number of items and totals; the form has a name, the items with their quantities, the total and, when editing, "Delete saved meal".

## Workouts

A toggle at the top of the tab switches between **Workouts** and **Stretching**.

### Workouts

```
(*Workouts)(Stretching)
[Log workout] [+ New workout]          Create or edit workout
[<]        December 2026         [>]   Name ___
December, 7 workouts                   Type (Strength)(Cardio)
month calendar with the days trained   Mode (Running)(Walking)(Cycling)
My workouts (3)                  [v]   Note ___
History                                [Archive workout]  history kept
Sun, Dec 13 · Strength A      [Edit]   [Save workout]
  55 min · ≈175 kcal estimated
```

- A day trained is filled with the primary color and has small icons on the right side: a dumbbell in the upper corner for strength and a runner in the lower corner for cardio (any mode). With both types, both show. Green, red and gray are reserved for habit marking.
- **My workouts** starts collapsed and closes again when another tab is opened. Expanded, each workout has "Log" and tapping its name edits it. The "Archived" chip lists the archived ones, which have no "Log" button and keep their history.
- A history line says where the calories come from: "310 kcal reported" or "≈175 kcal estimated". Without a weight on or before the date it asks for one instead.

### Workout log pop-up

```
Log workout
(*Strength A)(Running)          chips only when opened by "Log workout"
Duration (min) ___
Distance (km) ___  Pace 6:24    cardio only, optional
Effort (Light)(Moderate)(Vigorous)
Active calories (kcal) ___
  Only what the exercise burned, not the day's total.
  ≈175 kcal estimated
Date ___    Note ___
[Save]   [Delete entry] when editing   [Cancel]
```

Effort and calories are optional; tapping the chosen effort again clears it. Running and walking show pace, and cycling shows speed.

### Stretching

```
(Workouts)(*Stretching)
[Log stretching] [+ New routine]          New or edit routine
[<]        December 2026         [>]      Name ___
December, 5 days stretched                Note ___
month calendar with the days stretched    [Archive routine]  history kept
My routines (2)                  [v]      [Save routine]
History
Sun, Dec 13 · Morning         [Edit]
  10 min
```

The calendar shows a number on a day with two or more logs. The log pop-up asks for an optional duration, the date and an optional note.

## Habits

### List

```
Habits                        [Categories] [+ New]
(*All)(Health)(Study)(Home)
[<]          Today, Dec 13                     [>]
(icon) Health                               1/2 [^]
  Read 20 pages                           streak 3
  [▲] [▼] [—] [Note]
(icon) Study                                0/1 [v]
Archived habits (1)                             [v]
```

- The list shows the habits that already existed on the day and are not archived, **grouped by category**, with categories and habits in alphabetical order. Each header shows how many are marked on the day and opens or closes its group. Groups start closed every time the app is started, and the opened ones stay open while the app is open.
- The marks are Done (triangle up), Not done (triangle down) and Neutral (dash). Tapping the chosen mark again clears the day.
- "Note" opens a pop-up ("What happened that day?"). It is disabled until the habit is marked, and clearing a mark that has a note asks first, because the note is deleted with it.
- Tapping a habit's name opens its detail.
- **Archived habits** appears when there is an archived habit in the selected category. It starts collapsed; each habit has "Restore", and tapping its name opens the detail with its history.

### Detail and editing

```
Read 20 pages                                Create or edit habit
(icon) category                              Name ___
Reminder 21:00 · Mon, Wed   [Edit]           Category (chips)
Why? and description                         Description ___
Current streak | Longest | In December       Why? ___
month calendar: done, not done,              (Reminder)  time ___  days
neutral, outline = unchecked                 [Save habit]
Notes by date, newest first                  [Archive habit]  history kept
```

The reminder notification shows only the name of the habit.

### Categories

```
(color) Name, no. of habits            [Edit] [Delete]
New category: Name ___   Color   Icon (optional)   [Create category]

Deleting a category with habits:
Move the 2 habits to: (Study)(Home)    [Move and delete] [Cancel]
```

A category has one of the ten category colors (never green, red or gray) and an optional icon from a fixed list of twenty-two, shown together as a colored circle. Names cannot repeat. A category with habits cannot be deleted while there is no other category.

## Body

### History

```
75.6 kg   -1.2 kg in 30 days                       [Profile]
Body fat (estimated or reported, with its date)   BMI
[Log weight or measurements]
Trend   (Weight)(Waist)(Abdomen)(Body fat)   (30)(90)(All)
Entries                               [Compare two entries]
  date · weight, tap to edit
```

The trend of weight includes its 7-day average.

### Log measurements and compare

```
Date ___                              Compare entries
(Weight only)(Basic)(Full)            A  [chips of entries]
Measuring rules                       B  [chips of entries]
Weight ___ kg       before 75.9       Measurement | A | B | Diff.
  How to measure
Neck ___ cm         before 38.0       A difference (B minus A) only exists
Body fat: estimate  [Enter another]   when both entries have the measurement.
[Save measurements]  [Delete entry]
```

"How to measure" shows the instruction and a schematic front view with the tape where the measurement is taken. For arms, forearms, thighs and calves only the side being measured is marked.

### Profile

```
Your numbers: BMI, body fat, BMR, expenditure without workouts
Activity factor 1.40 (from your daily activity)          [Adjust]
About you: Name, sex, birth date, height
Daily activity, outside workouts (Seated)(Standing)(Physical)
Goal (Lose)(Maintain)(Gain)
[Save]
```

## Progress

Opened from the Today menu or by tapping "Recent phase". Sections are chips: Week, Diet, Water, Workouts, Stretching, Habits and Body. All but Week and Body have a period: (7)(30)(90)(All).

```
Week        [<] Dec 13 to Dec 19 [>]   Sunday to Saturday
            Diet: average intake and balance, complete days, meals by quality
            Workouts: count, time, distance     Stretching: days stretched
            Habits: completed, done, not done
            Water: average per day, days on target
            Body: change in weight and waist
Diet        calories per day with the target line · balance per day (complete days)
            average of complete days against the target · days on target
Water       water per day with the target line · average · days on target
Workouts    total, time, distance · by type · cardio distance and average pace or speed
            month calendar, as on the Workouts tab
Stretching  days stretched · month calendar
Habits      rate overall and by category · per habit: rate, streak, longest and a row
            of green, red and gray cells (up to 90 days, opens at the latest)
Body        trend chart (30)(90)(All) with optional calorie balance bars
            latest weight, BMI and body fat · compare two entries
```

## Settings and notifications

### Settings

```
[Notifications]
[Meal types]
Theme             (Light)(*Dark)(System)
Calorie balance   Balance margin ___ kcal   [Save margin]
Backup            [Export backup (JSON)]
Spreadsheet (CSV) (Diet)(Water)(Workouts)(Stretching)(Habits)(Body)
                  [Export spreadsheet (CSV)]
Import            (*Merge)(Replace)   [Import backup (JSON)]
```

Exporting opens the share sheet. Importing asks for the file, checks it (a file that is not a backup of this app, or one in an older format, shows a message and changes nothing), asks "Merge this backup?" or "Replace all data?" with the date and the number of records, and reports what happened.

### Notifications

```
Morning summary    Time 07:00                         (Off)
What is left       Time 1 15:00 (Off) [Remove]
                   Time 2 19:00 (Off) [Remove]
                   (kcal)(Protein)(Carbs)(Fat)(Water)   [Add a time]
Day summary        Time 21:30                         (Off)
Measurement day    Time 06:30                         (Off)
                   (Sun)(Mon)(Tue)(Wed)(Thu)(Fri)(Sat)
```

All reminders start off. Every change is saved at once, and the permission is asked when the first one is turned on. Habit reminders are set in each habit.
