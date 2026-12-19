const SHORT_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** Days of the week as stored: "1,3,5", 0 for Sunday to 6 for Saturday, in order, no repeats. */
export function serializeReminderDays(days: readonly number[]): string {
  return [...new Set(days)].sort((a, b) => a - b).join(',');
}

/** The days in a stored value. Anything that is not a day of the week is dropped. */
export function parseReminderDays(text: string | null): number[] {
  if (!text) return [];
  const days = text
    .split(',')
    .map((part) => Number(part))
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  return [...new Set(days)].sort((a, b) => a - b);
}

/** "Every day", "Mon, Wed, Fri" or "Weekdays". */
export function formatReminderDays(days: readonly number[]): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 7) return 'Every day';
  if (sorted.join(',') === '1,2,3,4,5') return 'Weekdays';
  return sorted.map((day) => SHORT_NAMES[day]).join(', ');
}
