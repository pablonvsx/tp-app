import { addDays, isValidTime } from './dates';
import { formatKcal, formatMl, formatNumber } from './format';
import { workoutCountLabel } from './workouts-summary';
import type { Habit, IsoDate, Nutrition, Plan, TimeOfDay } from './types';
import type { FieldErrors, Validation } from './validation';

/*
 * What to schedule and with which text. The phone adapter only carries it out. The text of a
 * notification is fixed when it is scheduled, so it reflects the data known at that moment.
 */

export type NotificationType = 'morning_summary' | 'missing' | 'day_summary' | 'measurement';

export type MissingItem = 'kcal' | 'protein' | 'carbohydrate' | 'fat' | 'water';

export const MISSING_ITEMS: readonly MissingItem[] = [
  'kcal',
  'protein',
  'carbohydrate',
  'fat',
  'water',
];

/** One row of the `notification` table: one type at one time. */
export interface NotificationSetting {
  /** Null while it is only a default, not saved yet. */
  id: string | null;
  type: NotificationType;
  time: TimeOfDay;
  /** Days of the week, 0 for Sunday to 6 for Saturday. Only the measurement day uses it. */
  days: number[];
  /** Only for `missing`. */
  items: MissingItem[];
  enabled: boolean;
}

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

const setting = (
  type: NotificationType,
  time: TimeOfDay,
  extra: Partial<NotificationSetting> = {},
): NotificationSetting => ({
  id: null,
  type,
  time,
  days: EVERY_DAY,
  items: [],
  enabled: false,
  ...extra,
});

/** The times of the sketch, all turned off. */
export const DEFAULT_NOTIFICATIONS: readonly NotificationSetting[] = [
  setting('morning_summary', '07:00'),
  setting('missing', '15:00', { items: [...MISSING_ITEMS] }),
  setting('missing', '19:00', { items: [...MISSING_ITEMS] }),
  setting('day_summary', '21:30'),
  setting('measurement', '06:30', { days: [0] }),
];

const TYPE_ORDER: readonly NotificationType[] = [
  'morning_summary',
  'missing',
  'day_summary',
  'measurement',
];

/** What the screen shows: the saved rows, plus the defaults of the types never saved. */
export function withDefaults(saved: readonly NotificationSetting[]): NotificationSetting[] {
  const savedTypes = new Set(saved.map((entry) => entry.type));
  return [...saved, ...DEFAULT_NOTIFICATIONS.filter((entry) => !savedTypes.has(entry.type))].sort(
    (a, b) =>
      TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || a.time.localeCompare(b.time),
  );
}

export type NotificationField = 'time' | 'days' | 'items';

export function validateNotificationSetting(
  value: NotificationSetting,
): Validation<NotificationSetting, NotificationField> {
  const errors: FieldErrors<NotificationField> = {};

  if (!isValidTime(value.time)) errors.time = 'Time: choose a valid time';
  if (value.type === 'measurement' && value.days.length === 0) errors.days = 'Choose at least one day';
  if (value.type === 'missing' && value.items.length === 0) errors.items = 'Choose at least one item';

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}

export type Trigger =
  | { kind: 'daily'; hour: number; minute: number }
  /** `weekday` is 1 for Sunday to 7 for Saturday, as the phone expects. */
  | { kind: 'weekly'; weekday: number; hour: number; minute: number }
  | { kind: 'date'; date: IsoDate; time: TimeOfDay };

export interface Schedule {
  id: string;
  title: string;
  body: string;
  trigger: Trigger;
}

/** The figures of today, for the texts that depend on the data. */
export interface DayFigures {
  plan: Plan | null;
  eaten: Nutrition;
  waterMl: number;
  habitsDone: number;
  habitsTotal: number;
  workouts: number;
}

export interface ScheduleInput {
  today: IsoDate;
  /** The time of day now, so nothing is scheduled in the past. */
  now: TimeOfDay;
  settings: readonly NotificationSetting[];
  habits: readonly Pick<Habit, 'id' | 'name' | 'reminderTime' | 'reminderDays' | 'archived'>[];
  day: DayFigures;
}

/** How many days ahead the reminders that depend on the data are scheduled. */
export const DAYS_AHEAD = 14;

const hourMinute = (time: TimeOfDay) => {
  const [hour, minute] = time.split(':').map(Number);
  return { hour, minute };
};

/** One schedule when every day is chosen, otherwise one per weekday. */
function repeating(
  id: string,
  title: string,
  body: string,
  time: TimeOfDay,
  days: readonly number[],
): Schedule[] {
  if (days.length === 7) return [{ id, title, body, trigger: { kind: 'daily', ...hourMinute(time) } }];
  return days.map((day) => ({
    id: `${id}-${day}`,
    title,
    body,
    trigger: { kind: 'weekly', weekday: day + 1, ...hourMinute(time) },
  }));
}

export function morningText(plan: Plan | null): string {
  if (!plan) return 'Open tp to set up your plan.';
  return [
    `${formatKcal(plan.kcal)} kcal`,
    `P ${formatNumber(plan.protein, 0)} g`,
    `C ${formatNumber(plan.carbohydrate, 0)} g`,
    `F ${formatNumber(plan.fat, 0)} g`,
    `water ${formatMl(plan.waterMl)} ml`,
  ].join(' · ');
}

/** What is still missing of the chosen items, or null when nothing is. */
export function missingText(items: readonly MissingItem[], day: DayFigures): string | null {
  const { plan, eaten } = day;
  if (!plan) return 'Open tp to see what is left today.';

  const grams = (target: number, done: number, name: string) =>
    Math.round(target - done) > 0 ? `${formatNumber(target - done, 0)} g ${name}` : null;
  const byItem: Record<MissingItem, string | null> = {
    kcal: Math.round(plan.kcal - eaten.kcal) > 0 ? `${formatKcal(plan.kcal - eaten.kcal)} kcal` : null,
    protein: grams(plan.protein, eaten.protein, 'protein'),
    carbohydrate: grams(plan.carbohydrate, eaten.carbohydrate, 'carbs'),
    fat: grams(plan.fat, eaten.fat, 'fat'),
    water: plan.waterMl - day.waterMl > 0 ? `${formatMl(plan.waterMl - day.waterMl)} ml water` : null,
  };
  const parts = MISSING_ITEMS.filter((item) => items.includes(item)).flatMap((item) =>
    byItem[item] === null ? [] : [byItem[item]],
  );
  return parts.length === 0 ? null : `Still missing: ${parts.join(' · ')}`;
}

export function daySummaryText(day: DayFigures): string {
  const parts = [
    day.plan
      ? `${formatKcal(day.eaten.kcal)} of ${formatKcal(day.plan.kcal)} kcal`
      : `${formatKcal(day.eaten.kcal)} kcal`,
    `water ${formatMl(day.waterMl)} ml`,
  ];
  if (day.habitsTotal > 0) parts.push(`habits ${day.habitsDone}/${day.habitsTotal}`);
  if (day.workouts > 0) parts.push(workoutCountLabel(day.workouts));
  return parts.join(' · ');
}

/** Today with its figures, then one a day with a general text, leaving out times already past. */
function dated(
  id: string,
  title: string,
  time: TimeOfDay,
  today: IsoDate,
  now: TimeOfDay,
  todayBody: string | null,
  laterBody: string,
): Schedule[] {
  return Array.from({ length: DAYS_AHEAD }, (_, index) => {
    const date = addDays(today, index);
    const body = index === 0 ? todayBody : laterBody;
    if (body === null || (index === 0 && time <= now)) return [];
    return [{ id: `${id}-${date}`, title, body, trigger: { kind: 'date' as const, date, time } }];
  }).flat();
}

export function buildSchedules(input: ScheduleInput): Schedule[] {
  const { today, now, day } = input;

  const fromSettings = input.settings
    .filter((entry) => entry.enabled)
    .flatMap((entry): Schedule[] => {
      const id = `${entry.type}-${entry.time}`;
      switch (entry.type) {
        case 'morning_summary':
          return repeating(id, "Today's targets", morningText(day.plan), entry.time, EVERY_DAY);
        case 'measurement':
          return repeating(id, 'Measurement day', 'Time to weigh and measure.', entry.time, entry.days);
        case 'missing':
          return dated(
            id,
            'What is left',
            entry.time,
            today,
            now,
            missingText(entry.items, day),
            'Open tp to see what is left today.',
          );
        case 'day_summary':
          return dated(
            id,
            'Your day',
            entry.time,
            today,
            now,
            daySummaryText(day),
            'Open tp to see your day.',
          );
      }
    });

  const fromHabits = input.habits.flatMap((habit) =>
    habit.archived || habit.reminderTime === null || habit.reminderDays.length === 0
      ? []
      : // Only the name: the "Why?" never leaves the app.
        repeating(`habit-${habit.id}`, 'Habit reminder', habit.name, habit.reminderTime, habit.reminderDays),
  );

  return [...fromSettings, ...fromHabits];
}
