import { datesIn, firstRecordDate, periodRange, weekOf } from '@/domain/progress-period';

describe('periodRange', () => {
  it('ends today and counts today in the period', () => {
    expect(periodRange('7', '2026-12-18', null)).toEqual({ from: '2026-12-12', to: '2026-12-18' });
    expect(periodRange('30', '2026-12-18', null).from).toBe('2026-11-19');
    expect(periodRange('90', '2026-12-18', null).from).toBe('2026-09-20');
  });

  it('starts "all" at the first record, or is just today without one', () => {
    expect(periodRange('all', '2026-12-18', '2026-03-02').from).toBe('2026-03-02');
    expect(periodRange('all', '2026-12-18', null)).toEqual({ from: '2026-12-18', to: '2026-12-18' });
    expect(periodRange('all', '2026-12-18', '2027-01-01').from).toBe('2026-12-18');
  });
});

describe('datesIn', () => {
  it('lists every date of the range', () => {
    expect(datesIn({ from: '2026-12-30', to: '2027-01-02' })).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
    expect(datesIn({ from: '2026-12-02', to: '2026-12-01' })).toEqual([]);
  });
});

describe('weekOf', () => {
  it('runs from Sunday to Saturday', () => {
    const week = { from: '2026-12-13', to: '2026-12-19' };

    expect(weekOf('2026-12-13')).toEqual(week); // Sunday
    expect(weekOf('2026-12-16')).toEqual(week); // Wednesday
    expect(weekOf('2026-12-19')).toEqual(week); // Saturday
    expect(weekOf('2026-12-20').from).toBe('2026-12-20');
  });
});

describe('firstRecordDate', () => {
  it('takes the earliest date of any list', () => {
    expect(
      firstRecordDate([{ date: '2026-12-10' }], [], [{ date: '2026-11-30' }, { date: '2026-12-01' }]),
    ).toBe('2026-11-30');
    expect(firstRecordDate([], [])).toBeNull();
  });
});
