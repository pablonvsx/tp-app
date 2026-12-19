import { pendingYesterday, type PendingInput } from '@/domain/pending';

const input = (overrides: Partial<PendingInput> = {}): PendingInput => ({
  today: '2026-12-16',
  habits: [],
  checks: [],
  yesterdayCompleted: false,
  firstMealDate: null,
  ...overrides,
});

const habit = (id: string, createdOn: string, archived = false) => ({ id, createdOn, archived });

describe('pendingYesterday', () => {
  it('has nothing to ask of a new user', () => {
    expect(pendingYesterday(input())).toBeNull();
  });

  it('counts the habits of yesterday with no mark', () => {
    const pending = pendingYesterday(
      input({
        habits: [habit('a', '2026-12-01'), habit('b', '2026-12-15'), habit('c', '2026-12-01')],
        checks: [{ habitId: 'a', date: '2026-12-15' }],
      }),
    );

    expect(pending).toEqual({ date: '2026-12-15', uncheckedHabits: 2, dietIncomplete: false });
  });

  it('ignores habits created today and archived ones', () => {
    const pending = pendingYesterday(
      input({ habits: [habit('a', '2026-12-16'), habit('b', '2026-12-01', true)] }),
    );

    expect(pending).toBeNull();
  });

  it('asks to complete the diet once meals have been logged before', () => {
    expect(pendingYesterday(input({ firstMealDate: '2026-12-10' }))).toEqual({
      date: '2026-12-15',
      uncheckedHabits: 0,
      dietIncomplete: true,
    });
    expect(pendingYesterday(input({ firstMealDate: '2026-12-16' }))).toBeNull();
  });

  it('is resolved once everything is marked', () => {
    const resolved = pendingYesterday(
      input({
        habits: [habit('a', '2026-12-01')],
        checks: [{ habitId: 'a', date: '2026-12-15' }],
        yesterdayCompleted: true,
        firstMealDate: '2026-12-10',
      }),
    );

    expect(resolved).toBeNull();
  });
});
