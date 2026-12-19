import {
  completionRate,
  formatPercent,
  habitsDueOn,
  monthCompletionRate,
  stateByDate,
  streaks,
} from '@/domain/habit-stats';
import type { HabitState } from '@/domain/types';

const mark = (date: string, state: HabitState) => ({ date, state });

describe('streaks', () => {
  it('is zero with no marks', () => {
    expect(streaks([], '2026-12-16')).toEqual({ current: 0, longest: 0 });
  });

  it('counts consecutive done marks', () => {
    const marks = [mark('2026-12-14', 'done'), mark('2026-12-15', 'done'), mark('2026-12-16', 'done')];

    expect(streaks(marks, '2026-12-16')).toEqual({ current: 3, longest: 3 });
  });

  it('is not broken by an unmarked day', () => {
    const marks = [mark('2026-12-10', 'done'), mark('2026-12-11', 'done'), mark('2026-12-14', 'done')];

    expect(streaks(marks, '2026-12-16')).toEqual({ current: 3, longest: 3 });
  });

  it('is neither broken nor extended by a neutral day', () => {
    const marks = [mark('2026-12-10', 'done'), mark('2026-12-11', 'neutral'), mark('2026-12-12', 'done')];

    expect(streaks(marks, '2026-12-16')).toEqual({ current: 2, longest: 2 });
  });

  it('is broken by a not done mark, keeping the longest', () => {
    const marks = [
      mark('2026-12-10', 'done'),
      mark('2026-12-11', 'done'),
      mark('2026-12-12', 'done'),
      mark('2026-12-13', 'not_done'),
      mark('2026-12-14', 'done'),
    ];

    expect(streaks(marks, '2026-12-16')).toEqual({ current: 1, longest: 3 });
  });

  it('has a current streak of zero right after a not done', () => {
    const marks = [mark('2026-12-10', 'done'), mark('2026-12-11', 'not_done')];

    expect(streaks(marks, '2026-12-16')).toEqual({ current: 0, longest: 1 });
  });

  it('ignores marks after the given day and does not depend on the order given', () => {
    const marks = [mark('2026-12-16', 'not_done'), mark('2026-12-12', 'done'), mark('2026-12-10', 'done')];

    expect(streaks(marks, '2026-12-14')).toEqual({ current: 2, longest: 2 });
    expect(streaks(marks, '2026-12-16')).toEqual({ current: 0, longest: 2 });
  });
});

describe('completionRate', () => {
  it('is done out of done plus not done', () => {
    const marks = [mark('2026-12-10', 'done'), mark('2026-12-11', 'done'), mark('2026-12-12', 'done'), mark('2026-12-13', 'not_done')];

    expect(completionRate(marks)).toBe(0.75);
  });

  it('does not count neutral days', () => {
    expect(completionRate([mark('2026-12-10', 'done'), mark('2026-12-11', 'neutral')])).toBe(1);
  });

  it('is null when there is nothing to count', () => {
    expect(completionRate([])).toBeNull();
    expect(completionRate([mark('2026-12-10', 'neutral')])).toBeNull();
  });
});

describe('monthCompletionRate', () => {
  it('uses only the marks of the month', () => {
    const marks = [
      mark('2026-11-30', 'not_done'),
      mark('2026-12-01', 'done'),
      mark('2026-12-02', 'not_done'),
      mark('2027-12-03', 'not_done'),
    ];

    expect(monthCompletionRate(marks, '2026-12')).toBe(0.5);
    expect(monthCompletionRate(marks, '2026-10')).toBeNull();
  });
});

describe('formatPercent', () => {
  it('rounds to a whole percent and shows a dash for nothing', () => {
    expect(formatPercent(0.75)).toBe('75%');
    expect(formatPercent(2 / 3)).toBe('67%');
    expect(formatPercent(1)).toBe('100%');
    expect(formatPercent(null)).toBe('–');
  });
});

describe('habitsDueOn', () => {
  const habits = [
    { id: 'old', createdOn: '2026-11-01', archived: false },
    { id: 'new', createdOn: '2026-12-10', archived: false },
    { id: 'archived', createdOn: '2026-11-01', archived: true },
  ];

  it('asks only for habits that already existed and are not archived', () => {
    expect(habitsDueOn(habits, '2026-12-09').map((habit) => habit.id)).toEqual(['old']);
    expect(habitsDueOn(habits, '2026-12-10').map((habit) => habit.id)).toEqual(['old', 'new']);
  });
});

describe('stateByDate', () => {
  it('maps each marked date to its state', () => {
    const states = stateByDate([mark('2026-12-10', 'done'), mark('2026-12-11', 'not_done')]);

    expect(states.get('2026-12-10')).toBe('done');
    expect(states.get('2026-12-11')).toBe('not_done');
    expect(states.get('2026-12-12')).toBeUndefined();
  });
});
