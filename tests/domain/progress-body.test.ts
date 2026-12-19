import { bodySeries, changeOver } from '@/domain/progress-body';

import { measurement } from '../support/measurement-factory';

const profile = { sex: 'male' as const, heightCm: 175 };

describe('bodySeries', () => {
  const entries = [
    measurement('2026-12-11', 79, { waist: 84 }),
    measurement('2026-12-10', 80, { neck: 38, abdomen: 85 }),
    measurement('2026-12-11', 80),
    measurement('2026-12-12', 78, { bodyFatReported: 18, bodyFatSource: 'bioimpedance' }),
  ];

  it('gives one value per date, oldest first', () => {
    expect(bodySeries(entries, 'weight', profile)).toEqual([
      { date: '2026-12-10', value: 80 },
      { date: '2026-12-11', value: 79.5 },
      { date: '2026-12-12', value: 78 },
    ]);
    expect(bodySeries(entries, 'waist', profile)).toEqual([{ date: '2026-12-11', value: 84 }]);
  });

  it('uses the reported body fat or the estimate', () => {
    const series = bodySeries(entries, 'bodyFat', profile);

    expect(series.map((point) => point.date)).toEqual(['2026-12-10', '2026-12-12']);
    expect(series[0].value).toBeCloseTo(16.9, 1);
    expect(series[1].value).toBe(18);
  });

  it('has only the reported body fat without a profile', () => {
    expect(bodySeries(entries, 'bodyFat', null)).toEqual([{ date: '2026-12-12', value: 18 }]);
  });
});

describe('changeOver', () => {
  const series = [
    { date: '2026-12-01', value: 82 },
    { date: '2026-12-08', value: 81 },
    { date: '2026-12-15', value: 80.4 },
  ];

  it('compares the last value of the period with the one before it', () => {
    expect(changeOver(series, '2026-12-14', '2026-12-20')).toBe(-0.6);
  });

  it('compares within the period when there is nothing before', () => {
    expect(changeOver(series, '2026-12-01', '2026-12-20')).toBe(-1.6);
  });

  it('is null with a single value or none in the period', () => {
    expect(changeOver(series, '2026-12-01', '2026-12-05')).toBeNull();
    expect(changeOver(series, '2026-12-16', '2026-12-20')).toBeNull();
    expect(changeOver([], '2026-12-01', '2026-12-20')).toBeNull();
  });
});
