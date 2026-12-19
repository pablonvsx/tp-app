import { waterRecords, waterSummary, workoutSummary } from '@/domain/progress-activity';

import { plan, waterLog } from '../support/diet-factory';

describe('water', () => {
  const records = waterRecords(
    ['2026-12-10', '2026-12-11', '2026-12-12'],
    [
      waterLog('a', '2026-12-10', '08:00', 2000),
      waterLog('b', '2026-12-10', '12:00', 600),
      waterLog('c', '2026-12-12', '08:00', 1000),
      waterLog('d', '2026-12-01', '08:00', 9000),
    ],
    [plan('p', '2026-12-01', { waterMl: 2500 })],
  );

  it('adds up each day against the target in effect', () => {
    expect(records).toEqual([
      { date: '2026-12-10', ml: 2600, targetMl: 2500 },
      { date: '2026-12-11', ml: null, targetMl: 2500 },
      { date: '2026-12-12', ml: 1000, targetMl: 2500 },
    ]);
  });

  it('averages the days with a log', () => {
    expect(waterSummary(records)).toEqual({
      loggedDays: 2,
      averageMl: 1800,
      targetDays: 1,
      daysWithTarget: 2,
    });
  });

  it('has no average or target without logs or plan', () => {
    expect(waterSummary(waterRecords(['2026-12-10'], [], []))).toEqual({
      loggedDays: 0,
      averageMl: null,
      targetDays: 0,
      daysWithTarget: 0,
    });
  });
});

describe('workoutSummary', () => {
  const workouts = [
    { id: 's', type: 'strength' as const, cardioMode: null },
    { id: 'r', type: 'cardio' as const, cardioMode: 'running' as const },
    { id: 'c', type: 'cardio' as const, cardioMode: 'cycling' as const },
  ];

  it('totals by type and averages pace over distance', () => {
    const summary = workoutSummary(
      [
        { workoutId: 's', durationMin: 60, distanceKm: null },
        { workoutId: 'r', durationMin: 30, distanceKm: 5 },
        { workoutId: 'r', durationMin: 14, distanceKm: 2 },
        { workoutId: 'r', durationMin: 20, distanceKm: null },
        { workoutId: 'c', durationMin: 60, distanceKm: null },
      ],
      workouts,
    );

    expect([summary.count, summary.minutes, summary.distanceKm]).toEqual([5, 184, 7]);
    expect(summary.byType).toEqual([
      { type: 'strength', count: 1, minutes: 60 },
      { type: 'cardio', count: 4, minutes: 124 },
    ]);
    expect(summary.cardio).toEqual([
      // 44 minutes over 7 km, leaving out the run with no distance.
      { mode: 'running', count: 3, distanceKm: 7, rate: '6:17 min/km' },
      { mode: 'cycling', count: 1, distanceKm: 0, rate: null },
    ]);
  });

  it('is empty without logs', () => {
    expect(workoutSummary([], workouts)).toEqual({
      count: 0,
      minutes: 0,
      distanceKm: 0,
      byType: [],
      cardio: [],
    });
  });
});
