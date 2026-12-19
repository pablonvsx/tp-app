import type { IsoDate, YearMonth } from './types';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function toUtc(date: IsoDate): number {
  const [, year, month, day] = ISO_DATE.exec(date)!;
  return Date.UTC(Number(year), Number(month) - 1, Number(day));
}

export function isValidIsoDate(value: string): value is IsoDate {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return (
    parsed.getUTCFullYear() === Number(year) &&
    parsed.getUTCMonth() === Number(month) - 1 &&
    parsed.getUTCDate() === Number(day)
  );
}

const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A time of day as HH:MM, 24 hours, as stored in meal and water logs. */
export function isValidTime(value: string): boolean {
  return TIME_OF_DAY.test(value);
}

/** Whole years completed on `onDate`. The caller passes "today": this never reads the clock. */
export function ageInYears(birthDate: IsoDate, onDate: IsoDate): number {
  const [birthYear, birthMonth, birthDay] = birthDate.split('-').map(Number);
  const [year, month, day] = onDate.split('-').map(Number);
  const hadBirthday = month > birthMonth || (month === birthMonth && day >= birthDay);
  return year - birthYear - (hadBirthday ? 0 : 1);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Days from `from` to `to`, negative when `to` is earlier. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** Day of the week, 0 for Sunday to 6 for Saturday. */
export function weekdayOf(date: IsoDate): number {
  return new Date(toUtc(date)).getUTCDay();
}

/** "Dec 13", for chart axes and short labels. */
export function formatShortDate(date: IsoDate): string {
  const [, month, day] = date.split('-').map(Number);
  return `${MONTH_NAMES[month - 1]} ${day}`;
}

/** "Dec 13", with the year only when it is not the current one: "Dec 13, 2025". */
export function formatEntryDate(date: IsoDate, today: IsoDate): string {
  const short = formatShortDate(date);
  return date.slice(0, 4) === today.slice(0, 4) ? short : `${short}, ${date.slice(0, 4)}`;
}

/**
 * "Sun, Dec 13" for display. Built from name tables instead of Intl, so the text is the
 * same on every runtime.
 */
export function formatDisplayDate(date: IsoDate): string {
  const [, month, day] = date.split('-').map(Number);
  return `${WEEKDAY_NAMES[weekdayOf(date)]}, ${MONTH_NAMES[month - 1]} ${day}`;
}

// ---- Months ----

const MONTH_FULL_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const pad2 = (value: number) => String(value).padStart(2, '0');

/** The month a date is in: "2026-12-13" gives "2026-12". */
export function monthOf(date: IsoDate): YearMonth {
  return date.slice(0, 7);
}

/** The month `count` months after (or before, if negative) `month`. */
export function addMonths(month: YearMonth, count: number): YearMonth {
  const [year, number] = month.split('-').map(Number);
  const total = year * 12 + (number - 1) + count;
  return `${Math.floor(total / 12)}-${pad2((total % 12) + 1)}`;
}

export function daysInMonth(month: YearMonth): number {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number, 0)).getUTCDate();
}

/** The first and last date of a month. */
export function monthBounds(month: YearMonth): { first: IsoDate; last: IsoDate } {
  return { first: `${month}-01`, last: `${month}-${pad2(daysInMonth(month))}` };
}

export function monthName(month: YearMonth): string {
  return MONTH_FULL_NAMES[Number(month.slice(5, 7)) - 1];
}

/** "December 2026". */
export function formatMonth(month: YearMonth): string {
  return `${monthName(month)} ${month.slice(0, 4)}`;
}

/**
 * The weeks of a month, Sunday first, seven cells each. Days outside the month are null.
 * Every week is full, so the grid can be drawn row by row.
 */
export function monthGrid(month: YearMonth): (IsoDate | null)[][] {
  const cells: (IsoDate | null)[] = Array.from({ length: weekdayOf(`${month}-01`) }, () => null);
  for (let day = 1; day <= daysInMonth(month); day += 1) cells.push(`${month}-${pad2(day)}`);
  while (cells.length % 7 !== 0) cells.push(null);

  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}
