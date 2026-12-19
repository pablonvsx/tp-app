import {
  describeWorkoutLog,
  formatPace,
  formatSpeed,
  paceMinPerKm,
  rateLabel,
  speedKmh,
} from '@/domain/workout-metrics';

describe('paceMinPerKm and speedKmh', () => {
  it('gives minutes per kilometre', () => {
    expect(paceMinPerKm(32, 5)).toBeCloseTo(6.4);
    expect(paceMinPerKm(60, 10)).toBe(6);
  });

  it('gives kilometres per hour', () => {
    expect(speedKmh(30, 12)).toBe(24);
    expect(speedKmh(90, 36)).toBe(24);
  });

  it('is null without a usable distance or duration', () => {
    expect(paceMinPerKm(32, null)).toBeNull();
    expect(paceMinPerKm(32, 0)).toBeNull();
    expect(speedKmh(30, null)).toBeNull();
    expect(speedKmh(30, 0)).toBeNull();
    expect(speedKmh(0, 10)).toBeNull();
  });
});

describe('formatPace and formatSpeed', () => {
  it('writes minutes and two-digit seconds', () => {
    expect(formatPace(6.4)).toBe('6:24 min/km');
    expect(formatPace(5)).toBe('5:00 min/km');
    expect(formatPace(5.05)).toBe('5:03 min/km');
  });

  it('carries seconds that round up to a full minute', () => {
    expect(formatPace(5.9999)).toBe('6:00 min/km');
  });

  it('writes speed with one decimal', () => {
    expect(formatSpeed(24)).toBe('24.0 km/h');
    expect(formatSpeed(23.46)).toBe('23.5 km/h');
  });
});

describe('rateLabel', () => {
  it('shows pace for running and walking and speed for cycling', () => {
    expect(rateLabel('running', 32, 5)).toBe('6:24 min/km');
    expect(rateLabel('walking', 60, 5)).toBe('12:00 min/km');
    expect(rateLabel('cycling', 30, 12)).toBe('24.0 km/h');
  });

  it('shows nothing without a distance or for other workouts', () => {
    expect(rateLabel('running', 32, null)).toBeNull();
    expect(rateLabel('cycling', 30, null)).toBeNull();
    expect(rateLabel(null, 55, null)).toBeNull();
  });
});

describe('describeWorkoutLog', () => {
  it('lists duration, distance and rate for a run', () => {
    expect(describeWorkoutLog({ cardioMode: 'running' }, { durationMin: 32, distanceKm: 5 })).toBe(
      '32 min · 5.0 km · 6:24 min/km',
    );
  });

  it('lists only the duration for strength', () => {
    expect(describeWorkoutLog({ cardioMode: null }, { durationMin: 55, distanceKm: null })).toBe('55 min');
  });

  it('lists the duration alone for cardio without a distance', () => {
    expect(describeWorkoutLog({ cardioMode: 'cycling' }, { durationMin: 45, distanceKm: null })).toBe('45 min');
  });

  it('tells a reported value from an estimate', () => {
    const log = { durationMin: 60, distanceKm: null };

    expect(describeWorkoutLog({ cardioMode: null }, log, { kcal: 310, source: 'reported' })).toBe(
      '60 min · 310 kcal reported',
    );
    expect(describeWorkoutLog({ cardioMode: null }, log, { kcal: 175, source: 'estimated' })).toBe(
      '60 min · ≈175 kcal estimated',
    );
  });
});
