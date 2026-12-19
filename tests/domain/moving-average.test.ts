import { dailyAverage, movingAverage } from '@/domain/moving-average';

const entry = (date: string, value: number) => ({ date, value });

describe('dailyAverage', () => {
  it('averages the entries of a date and sorts by date', () => {
    expect(
      dailyAverage([entry('2026-12-11', 80), entry('2026-12-10', 81), entry('2026-12-11', 79)]),
    ).toEqual([entry('2026-12-10', 81), entry('2026-12-11', 79.5)]);
  });
});

describe('movingAverage', () => {
  it('averages the last seven calendar days up to each entry', () => {
    const result = movingAverage([
      entry('2026-12-01', 90),
      entry('2026-12-05', 80),
      entry('2026-12-08', 70),
      entry('2026-12-20', 60),
    ]);

    // December 8th looks back to the 2nd, so the 1st is left out.
    expect(result.map((point) => point.value)).toEqual([90, 85, 75, 60]);
  });

  it('accepts another window', () => {
    const result = movingAverage([entry('2026-12-01', 10), entry('2026-12-02', 20)], 2);

    expect(result.map((point) => point.value)).toEqual([10, 15]);
  });

  it('is empty without entries', () => {
    expect(movingAverage([])).toEqual([]);
  });
});
