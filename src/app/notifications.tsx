import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip, MultiChipGroup } from '@/components/chip';
import { nowTime, todayIso } from '@/components/local-date';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TimeField } from '@/components/time-field';
import { ensureNotificationPermission } from '@/db/notification-device';
import {
  deleteNotification,
  listNotifications,
  saveNotification,
} from '@/db/repositories/notification-repository';
import { rescheduleNotifications } from '@/db/reschedule';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import {
  MISSING_ITEMS,
  validateNotificationSetting,
  withDefaults,
  type MissingItem,
  type NotificationSetting,
  type NotificationType,
} from '@/domain/notifications';
import { spacing } from '@/theme/tokens';

const ITEM_LABELS: Record<MissingItem, string> = {
  kcal: 'kcal',
  protein: 'Protein',
  carbohydrate: 'Carbs',
  fat: 'Fat',
  water: 'Water',
};

const DAY_OPTIONS = [
  { value: '0', label: 'Sun' },
  { value: '1', label: 'Mon' },
  { value: '2', label: 'Tue' },
  { value: '3', label: 'Wed' },
  { value: '4', label: 'Thu' },
  { value: '5', label: 'Fri' },
  { value: '6', label: 'Sat' },
] as const;

const CARDS: readonly { type: NotificationType; title: string; description: string }[] = [
  { type: 'morning_summary', title: 'Morning summary', description: "Today's targets." },
  { type: 'missing', title: 'What is left', description: 'What is still missing of the items chosen.' },
  { type: 'day_summary', title: 'Day summary', description: 'How the day went.' },
  { type: 'measurement', title: 'Measurement day', description: 'A reminder to weigh and measure.' },
];

/** Times offered to a new "What is left" reminder, the first one not in use. */
const EXTRA_TIMES = ['12:00', '17:00', '21:00', '10:00', '14:00', '18:00'];

export default function NotificationsScreen() {
  const ctx = useDbContext();
  const { data, error, reload } = useScreenQuery(async ({ db }) =>
    withDefaults(await listNotifications(db)),
  );
  const [message, setMessage] = useState<string | null>(null);
  // A second tap before the list reloads would insert the same default row twice.
  const saving = useRef(false);

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load notifications: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const apply = async () => {
    reload();
    await rescheduleNotifications(ctx.db, todayIso(), nowTime());
  };

  /**
   * Saves the rows of one type after a change. All of them are saved together: a type with one
   * saved row no longer shows its other default times.
   */
  const save = async (changed: readonly NotificationSetting[], turningOn = false) => {
    setMessage(null);
    for (const setting of changed) {
      const check = validateNotificationSetting(setting);
      if (!check.ok) {
        setMessage(Object.values(check.errors)[0]!);
        return;
      }
    }
    const times = changed.map((setting) => setting.time);
    if (new Set(times).size !== times.length) {
      setMessage('There is already a reminder at this time.');
      return;
    }
    if (saving.current) return;
    saving.current = true;
    try {
      if (turningOn && !(await ensureNotificationPermission())) {
        setMessage('Notifications are not allowed. Allow them for Expo Go in the phone settings.');
        return;
      }
      for (const setting of changed) await saveNotification(ctx, setting);
      await apply();
    } catch (cause) {
      setMessage(`Could not save: ${String(cause)}`);
    } finally {
      saving.current = false;
    }
  };

  return (
    <Screen>
      {message ? <ThemedText themeColor="accentSoft">{message}</ThemedText> : null}

      {CARDS.map((card) => {
        const rows = data.filter((setting) => setting.type === card.type);
        const change = (index: number, patch: Partial<NotificationSetting>) =>
          rows.map((row, position) => (position === index ? { ...row, ...patch } : row));

        return (
          <Card key={card.type} title={card.title}>
            <ThemedText type="small" themeColor="textSecondary">
              {card.description}
            </ThemedText>

            {rows.map((row, index) => (
              <View key={row.id ?? `default-${row.time}`} style={styles.row}>
                <View style={styles.grow}>
                  <TimeField
                    label={rows.length > 1 ? `Time ${index + 1}` : 'Time'}
                    value={row.time}
                    onChange={(time) => save(change(index, { time }))}
                  />
                </View>
                <Chip
                  label={row.enabled ? 'On' : 'Off'}
                  selected={row.enabled}
                  onPress={() => save(change(index, { enabled: !row.enabled }), !row.enabled)}
                />
                {card.type === 'missing' && rows.length > 1 ? (
                  <Button
                    title="Remove"
                    variant="link"
                    onPress={async () => {
                      // Save the others first, so they stay as they are on screen.
                      await save(rows.filter((_, position) => position !== index));
                      if (row.id !== null) await deleteNotification(ctx, row.id);
                      await apply();
                    }}
                  />
                ) : null}
              </View>
            ))}

            {card.type === 'missing' ? (
              <>
                <MultiChipGroup
                  options={MISSING_ITEMS.map((item) => ({ value: item, label: ITEM_LABELS[item] }))}
                  values={rows[0]?.items ?? []}
                  onChange={(items) => save(rows.map((row) => ({ ...row, items })))}
                />
                <Button
                  title="Add a time"
                  variant="secondary"
                  onPress={() => {
                    const time = EXTRA_TIMES.find((option) => !rows.some((row) => row.time === option));
                    if (!time) return;
                    save([...rows, { ...rows[0], id: null, time, enabled: false }]);
                  }}
                />
              </>
            ) : null}

            {card.type === 'measurement' ? (
              <MultiChipGroup
                options={DAY_OPTIONS}
                values={(rows[0]?.days ?? []).map(String)}
                onChange={(values) =>
                  save(rows.map((row) => ({ ...row, days: values.map(Number) })))
                }
              />
            ) : null}
          </Card>
        );
      })}

      <ThemedText type="small" themeColor="textSecondary">
        Habit reminders are set in each habit. The text of a reminder is prepared when the app is
        open, so it reflects the data at that moment. Android may deliver it a little late.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.two,
  },
  grow: {
    flex: 1,
  },
});
