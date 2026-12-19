import {
  describeStretchLog,
  stretchCountLabel,
  stretchedDays,
  stretchedDaysLabel,
} from '@/domain/stretching-summary';

describe('stretching summary', () => {
  it('counts a day with two sessions once', () => {
    expect(
      stretchedDays([{ date: '2026-12-10' }, { date: '2026-12-10' }, { date: '2026-12-11' }]),
    ).toBe(2);
    expect(stretchedDays([])).toBe(0);
  });

  it('writes the labels', () => {
    expect(stretchedDaysLabel(0)).toBe('No days stretched');
    expect(stretchedDaysLabel(1)).toBe('1 day stretched');
    expect(stretchedDaysLabel(5)).toBe('5 days stretched');
    expect(stretchCountLabel(1)).toBe('1 stretch');
    expect(stretchCountLabel(2)).toBe('2 stretches');
    expect(describeStretchLog({ durationMin: 15 })).toBe('15 min');
    expect(describeStretchLog({ durationMin: null })).toBeNull();
  });
});
