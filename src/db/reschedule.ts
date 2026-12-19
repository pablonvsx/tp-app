import type { Queryable } from './database-types';
import { loadScheduleInput } from './notification-data';
import { replaceSchedules } from './notification-device';
import { buildSchedules } from '@/domain/notifications';
import type { IsoDate, TimeOfDay } from '@/domain/types';

// One run at a time: two at once would cancel each other's reminders.
let queue: Promise<void> = Promise.resolve();

/** Schedules the reminders again from the data as it is now. */
export function rescheduleNotifications(
  db: Queryable,
  today: IsoDate,
  now: TimeOfDay,
): Promise<void> {
  queue = queue
    .catch(() => {})
    .then(async () => replaceSchedules(buildSchedules(await loadScheduleInput(db, today, now))));
  return queue;
}
