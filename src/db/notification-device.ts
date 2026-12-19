import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import type { Schedule, Trigger } from '@/domain/notifications';

/*
 * The only place that talks to the phone's notifications. It uses native modules, so it has no
 * automated test: what to schedule is decided by pure functions tested in src/domain.
 * Only local notifications, which Expo Go supports.
 */

const CHANNEL_ID = 'reminders';

// Without a handler, a notification that arrives while the app is open is not shown.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function createChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Reminders',
    importance: AndroidImportance.DEFAULT,
  });
}

/**
 * Creates the Android channel and asks for permission when it was not given yet. The channel
 * comes first: Android 13 only shows the question once one exists. False when refused.
 */
export async function ensureNotificationPermission(): Promise<boolean> {
  await createChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const answer = await Notifications.requestPermissionsAsync();
  return answer.granted;
}

function toTrigger(trigger: Trigger): Notifications.SchedulableNotificationTriggerInput {
  if (trigger.kind === 'daily') {
    return {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: trigger.hour,
      minute: trigger.minute,
      channelId: CHANNEL_ID,
    };
  }
  if (trigger.kind === 'weekly') {
    return {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: trigger.weekday,
      hour: trigger.hour,
      minute: trigger.minute,
      channelId: CHANNEL_ID,
    };
  }
  const [year, month, day] = trigger.date.split('-').map(Number);
  const [hour, minute] = trigger.time.split(':').map(Number);
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: new Date(year, month - 1, day, hour, minute),
    channelId: CHANNEL_ID,
  };
}

/**
 * Makes the phone's schedule match `schedules`. The new ones are scheduled first (the same
 * identifier replaces the old one) and only then the leftovers are cancelled, so an app
 * suspended halfway never ends up with fewer reminders. Without permission nothing is done.
 */
export async function replaceSchedules(schedules: readonly Schedule[]): Promise<void> {
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  if (schedules.length > 0) await createChannel();

  for (const schedule of schedules) {
    await Notifications.scheduleNotificationAsync({
      identifier: schedule.id,
      content: { title: schedule.title, body: schedule.body },
      trigger: toTrigger(schedule.trigger),
    });
  }

  const wanted = new Set(schedules.map((schedule) => schedule.id));
  for (const existing of await Notifications.getAllScheduledNotificationsAsync()) {
    if (!wanted.has(existing.identifier)) {
      await Notifications.cancelScheduledNotificationAsync(existing.identifier);
    }
  }
}
