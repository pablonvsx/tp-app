import { formatReminderDays, parseReminderDays, serializeReminderDays } from '@/domain/reminder-days';

describe('serializeReminderDays and parseReminderDays', () => {
  it('writes days in order without repeats', () => {
    expect(serializeReminderDays([5, 1, 3, 1])).toBe('1,3,5');
    expect(serializeReminderDays([])).toBe('');
  });

  it('reads them back', () => {
    expect(parseReminderDays('1,3,5')).toEqual([1, 3, 5]);
    expect(parseReminderDays(serializeReminderDays([0, 6]))).toEqual([0, 6]);
  });

  it('reads nothing from an empty or missing value', () => {
    expect(parseReminderDays(null)).toEqual([]);
    expect(parseReminderDays('')).toEqual([]);
  });

  it('drops anything that is not a day of the week', () => {
    expect(parseReminderDays('1,x,9,-1,3,3,2.5')).toEqual([1, 3]);
  });
});

describe('formatReminderDays', () => {
  it('names the days', () => {
    expect(formatReminderDays([1, 3, 5])).toBe('Mon, Wed, Fri');
    expect(formatReminderDays([6, 0])).toBe('Sun, Sat');
  });

  it('uses short names for every day and for weekdays', () => {
    expect(formatReminderDays([0, 1, 2, 3, 4, 5, 6])).toBe('Every day');
    expect(formatReminderDays([5, 4, 3, 2, 1])).toBe('Weekdays');
  });
});
