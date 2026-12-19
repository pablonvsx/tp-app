import { useEffect } from 'react';
import { AppState } from 'react-native';

import { nowTime, todayIso } from '@/components/local-date';
import { rescheduleNotifications } from '@/db/reschedule';
import { useDbContext } from '@/db/use-db-context';

/**
 * Keeps the reminders up to date: when the app opens, comes back and leaves, so their text
 * reflects the latest data. Renders nothing.
 */
export function ReminderScheduler() {
  const { db } = useDbContext();

  useEffect(() => {
    const run = () => {
      rescheduleNotifications(db, todayIso(), nowTime()).catch((cause: unknown) => {
        console.warn(`Could not schedule reminders: ${String(cause)}`);
      });
    };
    run();
    const subscription = AppState.addEventListener('change', run);
    return () => subscription.remove();
  }, [db]);

  return null;
}
