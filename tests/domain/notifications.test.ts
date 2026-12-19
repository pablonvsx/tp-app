import {
  buildSchedules,
  DAYS_AHEAD,
  DEFAULT_NOTIFICATIONS,
  daySummaryText,
  missingText,
  morningText,
  validateNotificationSetting,
  withDefaults,
  type DayFigures,
  type NotificationSetting,
  type ScheduleInput,
} from '@/domain/notifications';

import { plan } from '../support/diet-factory';

const day = (overrides: Partial<DayFigures> = {}): DayFigures => ({
  plan: plan('p', '2026-12-01'), // 2,200 kcal, 150 g protein, 240 g carbs, 70 g fat, 2,500 ml
  eaten: { kcal: 1460, protein: 82, carbohydrate: 160, fat: 48, fiber: null },
  waterMl: 1500,
  habitsDone: 3,
  habitsTotal: 5,
  workouts: 1,
  ...overrides,
});

const on = (type: NotificationSetting['type'], overrides: Partial<NotificationSetting> = {}) => ({
  ...DEFAULT_NOTIFICATIONS.find((entry) => entry.type === type)!,
  enabled: true,
  ...overrides,
});

const input = (overrides: Partial<ScheduleInput> = {}): ScheduleInput => ({
  today: '2026-12-18',
  now: '10:00',
  settings: [],
  habits: [],
  day: day(),
  ...overrides,
});

describe('defaults', () => {
  it('starts with every reminder of the sketch turned off', () => {
    expect(DEFAULT_NOTIFICATIONS.map((entry) => [entry.type, entry.time, entry.enabled])).toEqual([
      ['morning_summary', '07:00', false],
      ['missing', '15:00', false],
      ['missing', '19:00', false],
      ['day_summary', '21:30', false],
      ['measurement', '06:30', false],
    ]);
  });

  it('fills in only the types that were never saved', () => {
    const saved = [on('missing', { id: 'm', time: '12:00' })];

    const shown = withDefaults(saved);

    expect(shown.map((entry) => `${entry.type} ${entry.time}`)).toEqual([
      'morning_summary 07:00',
      'missing 12:00',
      'day_summary 21:30',
      'measurement 06:30',
    ]);
  });
});

describe('validateNotificationSetting', () => {
  it('needs a valid time, days for the measurement and items for what is missing', () => {
    expect(validateNotificationSetting(on('morning_summary')).ok).toBe(true);
    expect(validateNotificationSetting(on('morning_summary', { time: '25:00' })).ok).toBe(false);
    expect(validateNotificationSetting(on('measurement', { days: [] })).ok).toBe(false);
    expect(validateNotificationSetting(on('missing', { items: [] })).ok).toBe(false);
  });
});

describe('texts', () => {
  it('lists the targets in the morning', () => {
    expect(morningText(day().plan)).toBe('2,200 kcal · P 150 g · C 240 g · F 70 g · water 2,500 ml');
    expect(morningText(null)).toBe('Open tp to set up your plan.');
  });

  it('says what is missing of the chosen items', () => {
    expect(missingText(['kcal', 'protein', 'water'], day())).toBe(
      'Still missing: 740 kcal · 68 g protein · 1,000 ml water',
    );
    expect(missingText(['fat', 'carbohydrate'], day())).toBe('Still missing: 80 g carbs · 22 g fat');
  });

  it('has nothing to say when the chosen items are met', () => {
    const met = day({ waterMl: 3000, eaten: { kcal: 2300, protein: 160, carbohydrate: 250, fat: 75, fiber: null } });

    expect(missingText(['kcal', 'protein', 'water'], met)).toBeNull();
  });

  it('sums up the day, leaving out habits and workouts that are not there', () => {
    expect(daySummaryText(day())).toBe('1,460 of 2,200 kcal · water 1,500 ml · habits 3/5 · 1 workout');
    expect(daySummaryText(day({ plan: null, habitsTotal: 0, workouts: 0 }))).toBe(
      '1,460 kcal · water 1,500 ml',
    );
  });
});

describe('buildSchedules', () => {
  it('schedules nothing while everything is off', () => {
    expect(buildSchedules(input({ settings: [...DEFAULT_NOTIFICATIONS] }))).toEqual([]);
  });

  it('repeats the morning summary every day', () => {
    const [morning] = buildSchedules(input({ settings: [on('morning_summary')] }));

    expect(morning.trigger).toEqual({ kind: 'daily', hour: 7, minute: 0 });
    expect(morning.body).toContain('2,200 kcal');
  });

  it('repeats the measurement day on the chosen weekdays, counted from Sunday as 1', () => {
    const schedules = buildSchedules(input({ settings: [on('measurement', { days: [0, 3] })] }));

    expect(schedules.map((entry) => entry.trigger)).toEqual([
      { kind: 'weekly', weekday: 1, hour: 6, minute: 30 },
      { kind: 'weekly', weekday: 4, hour: 6, minute: 30 },
    ]);
    expect(new Set(schedules.map((entry) => entry.id)).size).toBe(2);
  });

  it('gives today its figures and the following days a general text', () => {
    const schedules = buildSchedules(input({ settings: [on('day_summary')] }));

    expect(schedules).toHaveLength(DAYS_AHEAD);
    expect(schedules[0]).toMatchObject({
      trigger: { kind: 'date', date: '2026-12-18', time: '21:30' },
      body: expect.stringContaining('habits 3/5'),
    });
    expect(schedules[1]).toMatchObject({
      trigger: { date: '2026-12-19' },
      body: 'Open tp to see your day.',
    });
  });

  it('leaves out today when its time has passed', () => {
    const schedules = buildSchedules(input({ settings: [on('day_summary')], now: '21:30' }));

    expect(schedules).toHaveLength(DAYS_AHEAD - 1);
    expect(schedules[0].trigger).toMatchObject({ date: '2026-12-19' });
  });

  it('skips today when nothing is missing, and keeps the next days', () => {
    const met = day({ waterMl: 3000, eaten: { kcal: 2300, protein: 160, carbohydrate: 250, fat: 75, fiber: null } });

    const schedules = buildSchedules(input({ settings: [on('missing')], day: met }));

    expect(schedules).toHaveLength(DAYS_AHEAD - 1);
  });

  it('keeps two times of the same reminder apart', () => {
    const schedules = buildSchedules(
      input({ settings: [on('missing'), on('missing', { time: '19:00' })] }),
    );

    expect(new Set(schedules.map((entry) => entry.id)).size).toBe(DAYS_AHEAD * 2);
  });

  it('reminds of each habit with a reminder by its name only', () => {
    const habit = { name: 'Read', reminderTime: '21:00', reminderDays: [0, 1, 2, 3, 4, 5, 6], archived: false };
    const schedules = buildSchedules(
      input({
        habits: [
          { id: 'a', ...habit },
          { id: 'b', ...habit, name: 'Walk', reminderDays: [1] },
          { id: 'c', ...habit, archived: true },
          { id: 'd', ...habit, reminderTime: null },
        ],
      }),
    );

    expect(schedules.map((entry) => [entry.body, entry.trigger.kind])).toEqual([
      ['Read', 'daily'],
      ['Walk', 'weekly'],
    ]);
  });
});
