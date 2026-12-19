import { habitsSummary } from '@/domain/progress-habits';
import type { HabitState } from '@/domain/types';

const check = (habitId: string, date: string, state: HabitState) => ({ habitId, date, state });

const summary = habitsSummary({
  dates: ['2026-12-10', '2026-12-11', '2026-12-12'],
  today: '2026-12-12',
  habits: [
    { id: 'walk', categoryId: 'health', name: 'Walk', createdOn: '2026-12-01' },
    { id: 'read', categoryId: 'study', name: 'Read', createdOn: '2026-12-11' },
  ],
  categories: [
    { id: 'health', name: 'Health', color: 'categorySky' },
    { id: 'study', name: 'Study', color: 'categoryAmber' },
    { id: 'empty', name: 'Empty', color: 'categoryGold' },
  ],
  checks: [
    check('walk', '2026-12-08', 'done'),
    check('walk', '2026-12-09', 'done'),
    check('walk', '2026-12-10', 'done'),
    check('walk', '2026-12-11', 'not_done'),
    check('walk', '2026-12-12', 'done'),
    check('read', '2026-12-11', 'neutral'),
    check('archived', '2026-12-10', 'not_done'),
  ],
});

describe('habitsSummary', () => {
  it('counts the marks of the period, without habits that are not listed', () => {
    expect([summary.done, summary.notDone]).toEqual([2, 1]);
    expect(summary.rate).toBeCloseTo(2 / 3);
  });

  it('gives a rate per category with habits', () => {
    expect(summary.categories.map((category) => [category.name, category.rate])).toEqual([
      ['Health', 2 / 3],
      ['Study', null],
    ]);
  });

  it('takes streaks from the whole history', () => {
    const walk = summary.habits[0];

    expect([walk.currentStreak, walk.longestStreak]).toEqual([1, 3]);
  });

  it('draws a cell per date, telling empty days from days before the habit', () => {
    expect(summary.habits[0].cells).toEqual(['done', 'not_done', 'done']);
    expect(summary.habits[1].cells).toEqual(['none', 'neutral', 'empty']);
  });
});
