import { logsInMonth, workoutCountLabel, workoutsPerDay, workoutTypesPerDay } from '@/domain/workouts-summary';

const log = (id: string, date: string) => ({ id, date });

describe('logsInMonth', () => {
  const logs = [
    log('a', '2026-12-11'),
    log('b', '2026-11-30'),
    log('c', '2026-12-13'),
    log('d', '2026-12-11'),
    log('e', '2027-12-01'),
  ];

  it('keeps only the month, latest first, and ties in their original order', () => {
    expect(logsInMonth(logs, '2026-12').map((entry) => entry.id)).toEqual(['c', 'a', 'd']);
  });

  it('is empty for a month with nothing', () => {
    expect(logsInMonth(logs, '2026-01')).toEqual([]);
  });
});

describe('workoutsPerDay', () => {
  it('counts the workouts of each day', () => {
    const counts = workoutsPerDay([log('a', '2026-12-11'), log('b', '2026-12-11'), log('c', '2026-12-13')]);

    expect([...counts]).toEqual([
      ['2026-12-11', 2],
      ['2026-12-13', 1],
    ]);
  });

  it('is empty without logs', () => {
    expect(workoutsPerDay([]).size).toBe(0);
  });
});

describe('workoutCountLabel', () => {
  it('counts workouts', () => {
    expect(workoutCountLabel(0)).toBe('No workouts');
    expect(workoutCountLabel(1)).toBe('1 workout');
    expect(workoutCountLabel(7)).toBe('7 workouts');
  });
});

describe('workoutTypesPerDay', () => {
  const workouts = [
    { id: 'a', type: 'strength' as const },
    { id: 'b', type: 'strength' as const },
    { id: 'run', type: 'cardio' as const },
  ];

  it('lists each type once per day', () => {
    const days = workoutTypesPerDay(
      [
        { date: '2026-12-14', workoutId: 'a' },
        { date: '2026-12-14', workoutId: 'b' },
        { date: '2026-12-14', workoutId: 'run' },
        { date: '2026-12-15', workoutId: 'run' },
      ],
      workouts,
    );

    expect([...days]).toEqual([
      ['2026-12-14', new Set(['strength', 'cardio'])],
      ['2026-12-15', new Set(['cardio'])],
    ]);
  });

  it('leaves out a log of an unknown workout', () => {
    expect(workoutTypesPerDay([{ date: '2026-12-14', workoutId: 'gone' }], workouts).size).toBe(0);
  });
});
