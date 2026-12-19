import {
  compareMeasurements,
  latestBodyFat,
  latestWeight,
  previousValue,
  sortNewestFirst,
  weightChange,
} from '@/domain/measurements';

import { measurement } from '../support/measurement-factory';

const man = { sex: 'male', heightCm: 175 } as const;

describe('latestWeight and sortNewestFirst', () => {
  const entries = [
    measurement('2026-12-01', 78),
    measurement('2026-12-14', 76.4),
    measurement('2026-12-08', 77.2),
  ];

  it('orders by date, newest first, without changing the input', () => {
    expect(sortNewestFirst(entries).map((entry) => entry.date)).toEqual([
      '2026-12-14',
      '2026-12-08',
      '2026-12-01',
    ]);
    expect(entries[0].date).toBe('2026-12-01');
  });

  it('returns the weight of the most recent entry', () => {
    expect(latestWeight(entries)).toEqual({ date: '2026-12-14', weight: 76.4 });
  });

  it('is unavailable without entries', () => {
    expect(latestWeight([])).toBeNull();
  });
});

describe('previousValue', () => {
  const entries = [
    measurement('2026-12-01', 78, { neck: 38 }),
    measurement('2026-12-08', 77.2),
    measurement('2026-12-14', 76.4, { neck: 37.6 }),
  ];

  it('finds the most recent entry that has the field', () => {
    expect(previousValue(entries, 'neck')).toEqual({ value: 37.6, date: '2026-12-14' });
    expect(previousValue(entries, 'weight')).toEqual({ value: 76.4, date: '2026-12-14' });
  });

  it('skips entries that lack the field', () => {
    expect(previousValue(entries, 'neck', { beforeDate: '2026-12-14' })).toEqual({
      value: 38,
      date: '2026-12-01',
    });
  });

  it('only looks at earlier dates when beforeDate is given', () => {
    expect(previousValue(entries, 'weight', { beforeDate: '2026-12-08' })).toEqual({
      value: 78,
      date: '2026-12-01',
    });
    expect(previousValue(entries, 'weight', { beforeDate: '2026-12-01' })).toBeNull();
  });

  it('skips the entry being edited', () => {
    const edited = entries[2];

    expect(previousValue(entries, 'weight', { excludeId: edited.id })).toEqual({
      value: 77.2,
      date: '2026-12-08',
    });
  });

  it('is unavailable when no entry has the field', () => {
    expect(previousValue(entries, 'waist')).toBeNull();
    expect(previousValue([], 'weight')).toBeNull();
  });
});

describe('weightChange', () => {
  const entries = [
    measurement('2026-11-10', 80),
    measurement('2026-11-20', 78.5),
    measurement('2026-12-14', 76.4),
  ];

  it('compares the latest entry with the earliest one inside the window', () => {
    expect(weightChange(entries, 30)).toEqual({ kg: -2.1, days: 24 });
  });

  it('reports the real span when the window is longer than the data', () => {
    expect(weightChange(entries.slice(1), 90)).toEqual({ kg: -2.1, days: 24 });
  });

  it('ignores entries older than the window', () => {
    expect(weightChange(entries, 25)).toEqual({ kg: -2.1, days: 24 });
    expect(weightChange(entries, 20)).toBeNull();
  });

  it('is unavailable with a single entry or only same-day entries', () => {
    expect(weightChange([measurement('2026-12-14', 76.4)], 30)).toBeNull();
    expect(
      weightChange([measurement('2026-12-14', 76.4), measurement('2026-12-14', 76.9)], 30),
    ).toBeNull();
    expect(weightChange([], 30)).toBeNull();
  });
});

describe('latestBodyFat', () => {
  const full = { neck: 38, abdomen: 85 };

  it('calculates from the most recent entry that has the needed measurements', () => {
    const result = latestBodyFat(
      [
        measurement('2026-12-01', 78, full),
        measurement('2026-12-14', 76.4),
        measurement('2026-12-10', 77, { neck: 38, abdomen: 84 }),
      ],
      man,
    );

    expect(result).toMatchObject({ origin: 'calculated', date: '2026-12-10' });
    expect(result!.value).toBeGreaterThan(0);
  });

  it('uses the entry date of the measurements, with the specification value', () => {
    const result = latestBodyFat([measurement('2026-12-01', 78, full)], man);

    expect(result!.value.toFixed(1)).toBe('16.9');
    expect(result!.date).toBe('2026-12-01');
  });

  it('prefers a reported value over the formula on the same entry', () => {
    const result = latestBodyFat(
      [
        measurement('2026-12-05', 77, {
          ...full,
          bodyFatReported: 18.5,
          bodyFatSource: 'bioimpedance',
        }),
      ],
      man,
    );

    expect(result).toEqual({
      value: 18.5,
      date: '2026-12-05',
      origin: 'reported',
      reportedSource: 'bioimpedance',
    });
  });

  it('prefers a more recent calculated entry over an older reported one', () => {
    const result = latestBodyFat(
      [
        measurement('2026-11-01', 80, { bodyFatReported: 20, bodyFatSource: 'lab_exam' }),
        measurement('2026-12-05', 77, full),
      ],
      man,
    );

    expect(result).toMatchObject({ origin: 'calculated', date: '2026-12-05' });
  });

  it('is unavailable when no entry can give a value', () => {
    expect(latestBodyFat([measurement('2026-12-14', 76.4)], man)).toBeNull();
    expect(latestBodyFat([], man)).toBeNull();
  });
});

describe('compareMeasurements', () => {
  const a = measurement('2026-11-29', 78, { neck: 38, waist: 84.5 });
  const b = measurement('2026-12-06', 77.2, { neck: 37.6, abdomen: 86 });
  const rows = compareMeasurements(a, b);
  const row = (field: string) => rows.find((candidate) => candidate.field === field)!;

  it('gives a difference (B minus A) only when both entries have the value', () => {
    expect(row('weight')).toEqual({ field: 'weight', a: 78, b: 77.2, difference: -0.8 });
    expect(row('neck').difference).toBe(-0.4);
  });

  it('keeps the values but no difference when one side is missing', () => {
    expect(row('waist')).toEqual({ field: 'waist', a: 84.5, b: null, difference: null });
    expect(row('abdomen')).toEqual({ field: 'abdomen', a: null, b: 86, difference: null });
    expect(row('hip').difference).toBeNull();
  });

  it('covers weight, every tape measurement and the reported body fat', () => {
    expect(rows).toHaveLength(15);
    expect(rows[0].field).toBe('weight');
    expect(rows[rows.length - 1].field).toBe('bodyFatReported');
  });
});
