import type { IsoDate, TimeOfDay } from '@/domain/types';

const pad = (value: number) => String(value).padStart(2, '0');

/** A Date as a local calendar date (YYYY-MM-DD). The only place the clock is read for dates. */
export function toIsoDate(date: Date): IsoDate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIso(): IsoDate {
  return toIsoDate(new Date());
}

/** A local Date at noon for a calendar date, safe from daylight saving shifts. */
export function fromIsoDate(date: IsoDate): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

/** A Date as a local time of day (HH:MM). */
export function toTime(date: Date): TimeOfDay {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function nowTime(): TimeOfDay {
  return toTime(new Date());
}

/** A Date today at the given time, to open the time picker on it. */
export function fromTime(time: TimeOfDay): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}
