import {
  estimatedActiveKcal,
  workoutEnergy,
  workoutKcalOn,
  workoutMet,
} from '@/domain/workout-energy';
import type { Effort } from '@/domain/types';

const strength = { type: 'strength', cardioMode: null } as const;
const running = { type: 'cardio', cardioMode: 'running' } as const;
const cycling = { type: 'cardio', cardioMode: 'cycling' } as const;
const walking = { type: 'cardio', cardioMode: 'walking' } as const;

const log = (durationMin: number, effort: Effort | null = null, activeKcal: number | null = null) => ({
  durationMin,
  effort,
  activeKcal,
});

describe('workoutMet', () => {
  it.each([
    ['strength', null, 2.8, 3.5, 6.0],
    ['cardio', 'running', 4.3, 7.3, 9.0],
    ['cardio', 'cycling', 4.3, 7.3, 9.0],
    ['cardio', 'walking', 2.8, 3.8, 4.8],
  ] as const)('gives the table of %s %s', (type, mode, light, moderate, vigorous) => {
    expect(workoutMet(type, mode, 'light')).toBe(light);
    expect(workoutMet(type, mode, 'moderate')).toBe(moderate);
    expect(workoutMet(type, mode, 'vigorous')).toBe(vigorous);
    expect(workoutMet(type, mode, null)).toBe(moderate);
  });
});

describe('workoutEnergy', () => {
  it.each([
    ['70 kg, strength, 60 min', strength, log(60), 70, 175],
    ['80 kg, running, 30 min', running, log(30), 80, 252],
    ['70 kg, walking, 60 min', walking, log(60), 70, 196],
    ['70 kg, vigorous strength, 60 min', strength, log(60, 'vigorous'), 70, 350],
    ['80 kg, light cycling, 30 min', cycling, log(30, 'light'), 80, 132],
  ] as const)('estimates %s', (_, workout, entry, weight, kcal) => {
    const energy = workoutEnergy(entry, workout, weight);

    expect(energy?.source).toBe('estimated');
    expect(energy?.kcal).toBeCloseTo(kcal);
  });

  it('prefers the reported value, with or without a weight', () => {
    const entry = log(60, 'vigorous', 300);

    expect(workoutEnergy(entry, strength, 70)).toEqual({ kcal: 300, source: 'reported' });
    expect(workoutEnergy(entry, strength, null)).toEqual({ kcal: 300, source: 'reported' });
  });

  it('has no estimate without a weight', () => {
    expect(workoutEnergy(log(60), strength, null)).toBeNull();
    expect(estimatedActiveKcal(1, 70, 60)).toBe(0);
  });
});

describe('workoutKcalOn', () => {
  const workouts = [
    { id: 's', ...strength },
    { id: 'r', ...running },
  ];
  const entry = (workoutId: string, date: string, durationMin: number, activeKcal: number | null = null) => ({
    workoutId,
    date,
    ...log(durationMin, null, activeKcal),
  });
  const logs = [
    entry('s', '2026-12-10', 60),
    entry('r', '2026-12-10', 30, 200),
    entry('s', '2026-12-11', 60),
    entry('gone', '2026-12-10', 60),
  ];

  it('adds the workouts of the day, reported and estimated', () => {
    expect(workoutKcalOn(logs, workouts, 70, '2026-12-10')).toBeCloseTo(375);
    expect(workoutKcalOn(logs, workouts, null, '2026-12-10')).toBe(200);
    expect(workoutKcalOn(logs, workouts, 70, '2026-12-12')).toBe(0);
  });
});
