import {
  addDays,
  addMonths,
  ageInYears,
  daysBetween,
  daysInMonth,
  formatEntryDate,
  formatMonth,
  formatShortDate,
  formatDisplayDate,
  isValidIsoDate,
  isValidTime,
  monthBounds,
  monthGrid,
  monthName,
  monthOf,
  weekdayOf,
} from '@/domain/dates';

describe('isValidIsoDate', () => {
  it('accepts real calendar dates', () => {
    expect(isValidIsoDate('2026-12-16')).toBe(true);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
  });

  it('rejects impossible or malformed dates', () => {
    expect(isValidIsoDate('2027-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('2026-12-32')).toBe(false);
    expect(isValidIsoDate('16/12/2026')).toBe(false);
    expect(isValidIsoDate('2026-1-5')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });
});

describe('ageInYears', () => {
  it('counts the year only once the birthday has passed', () => {
    expect(ageInYears('1990-06-15', '2026-06-14')).toBe(35);
    expect(ageInYears('1990-06-15', '2026-06-15')).toBe(36);
    expect(ageInYears('1990-06-15', '2026-12-31')).toBe(36);
  });

  it('handles a birthday on the last day of the year and on Feb 29', () => {
    expect(ageInYears('2000-12-31', '2026-12-30')).toBe(25);
    expect(ageInYears('2000-12-31', '2026-12-31')).toBe(26);
    expect(ageInYears('2000-02-29', '2027-02-28')).toBe(26);
    expect(ageInYears('2000-02-29', '2027-03-01')).toBe(27);
  });
});

describe('addDays and daysBetween', () => {
  it('moves across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-16', 0)).toBe('2026-12-16');
  });

  it('counts whole days, negative when going back', () => {
    expect(daysBetween('2026-11-16', '2026-12-16')).toBe(30);
    expect(daysBetween('2026-12-16', '2026-11-16')).toBe(-30);
    expect(daysBetween('2026-12-16', '2026-12-16')).toBe(0);
  });
});

describe('weekdayOf', () => {
  it('returns 0 for Sunday to 6 for Saturday', () => {
    expect(weekdayOf('2026-12-13')).toBe(0);
    expect(weekdayOf('2026-12-14')).toBe(1);
    expect(weekdayOf('2026-12-19')).toBe(6);
  });

  it('handles leap days and year changes', () => {
    expect(weekdayOf('2028-02-29')).toBe(2);
    expect(weekdayOf('2027-01-01')).toBe(5);
  });
});

describe('formatDisplayDate', () => {
  it('writes the weekday, month and day without a leading zero', () => {
    expect(formatDisplayDate('2026-12-13')).toBe('Sun, Dec 13');
    expect(formatDisplayDate('2027-01-05')).toBe('Tue, Jan 5');
    expect(formatDisplayDate('2028-02-29')).toBe('Tue, Feb 29');
  });
});

describe('isValidTime', () => {
  it('accepts 24-hour times as HH:MM', () => {
    expect(isValidTime('00:00')).toBe(true);
    expect(isValidTime('08:05')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
  });

  it('rejects other shapes and out-of-range values', () => {
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('12:60')).toBe(false);
    expect(isValidTime('8:05')).toBe(false);
    expect(isValidTime('12:30:00')).toBe(false);
    expect(isValidTime('')).toBe(false);
  });
});

describe('months', () => {
  it('finds the month of a date', () => {
    expect(monthOf('2026-12-13')).toBe('2026-12');
  });

  it('moves across year boundaries in both directions', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-03', 12)).toBe('2027-03');
    expect(addMonths('2026-12', -24)).toBe('2024-12');
    expect(addMonths('2026-05', 0)).toBe('2026-05');
  });

  it('knows how many days a month has, including leap years', () => {
    expect(daysInMonth('2026-12')).toBe(31);
    expect(daysInMonth('2026-04')).toBe(30);
    expect(daysInMonth('2026-02')).toBe(28);
    expect(daysInMonth('2028-02')).toBe(29);
    expect(daysInMonth('2100-02')).toBe(28);
  });

  it('gives the first and last date of a month', () => {
    expect(monthBounds('2028-02')).toEqual({ first: '2028-02-01', last: '2028-02-29' });
    expect(monthBounds('2026-12')).toEqual({ first: '2026-12-01', last: '2026-12-31' });
  });

  it('names a month', () => {
    expect(monthName('2026-12')).toBe('December');
    expect(monthName('2026-01')).toBe('January');
    expect(formatMonth('2026-12')).toBe('December 2026');
  });
});

describe('monthGrid', () => {
  it('lays out weeks from Sunday, padding the start and the end with nulls', () => {
    const grid = monthGrid('2026-12'); // December 1st is a Tuesday

    expect(grid).toHaveLength(5);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    expect(grid[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(grid[4]).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null]);
    expect(grid.flat().filter((cell) => cell !== null)).toHaveLength(31);
  });

  it('has no padding when a month fills whole weeks', () => {
    const grid = monthGrid('2026-02'); // starts on a Sunday and has 28 days

    expect(grid).toHaveLength(4);
    expect(grid.flat().every((cell) => cell !== null)).toBe(true);
  });

  it('puts every day in the column of its weekday', () => {
    for (const week of monthGrid('2028-02')) {
      week.forEach((cell, column) => {
        if (cell !== null) expect(weekdayOf(cell)).toBe(column);
      });
    }
  });
});

describe('formatShortDate', () => {
  it('writes the month and day', () => {
    expect(formatShortDate('2026-12-13')).toBe('Dec 13');
    expect(formatShortDate('2027-01-05')).toBe('Jan 5');
  });
});

describe('formatEntryDate', () => {
  it('leaves the current year out', () => {
    expect(formatEntryDate('2026-12-13', '2026-12-18')).toBe('Dec 13');
    expect(formatEntryDate('2026-01-05', '2026-12-18')).toBe('Jan 5');
  });

  it('shows another year', () => {
    expect(formatEntryDate('2025-12-13', '2026-12-18')).toBe('Dec 13, 2025');
  });
});
