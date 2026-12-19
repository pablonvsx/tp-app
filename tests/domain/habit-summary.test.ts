import { describeCategoryHabits, habitsByCategory } from '@/domain/habit-summary';

const categories = [
  { id: 'health', name: 'Health' },
  { id: 'study', name: 'Study' },
  { id: 'home', name: 'Home' },
];
const habit = (id: string, categoryId: string, createdOn = '2026-12-01') => ({
  id,
  categoryId,
  createdOn,
  archived: false,
});

describe('habitsByCategory', () => {
  const habits = [habit('walk', 'health'), habit('water', 'health'), habit('read', 'study')];

  it('counts the marks and what is left, skipping categories with no habits that day', () => {
    const summary = habitsByCategory(
      categories,
      [...habits, habit('later', 'home', '2026-12-17')],
      [
        { habitId: 'walk', date: '2026-12-16', state: 'done' },
        { habitId: 'read', date: '2026-12-15', state: 'done' },
      ],
      '2026-12-16',
    );

    expect(summary).toEqual([
      { categoryId: 'health', name: 'Health', done: 1, notDone: 0, neutral: 0, left: 1 },
      { categoryId: 'study', name: 'Study', done: 0, notDone: 0, neutral: 0, left: 1 },
    ]);
  });
});

describe('describeCategoryHabits', () => {
  const base = { categoryId: 'c', name: 'C', done: 0, notDone: 0, neutral: 0, left: 0 };

  it('says how many are left first', () => {
    expect(describeCategoryHabits({ ...base, done: 1, left: 2 })).toBe('2 left');
  });

  it('describes the marks once nothing is left', () => {
    expect(describeCategoryHabits({ ...base, done: 3, notDone: 1, neutral: 1 })).toBe(
      '3 done · 1 not done · 1 neutral',
    );
    expect(describeCategoryHabits({ ...base, notDone: 1 })).toBe('1 not done');
  });
});
