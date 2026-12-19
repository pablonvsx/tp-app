import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { DayNavigator } from '@/components/day-navigator';
import { nowTime, todayIso } from '@/components/local-date';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { WaterCard } from '@/components/water-card';
import { WaterForm } from '@/components/water-form';
import { getPlanInEffect } from '@/db/repositories/plan-repository';
import {
  addWater,
  deleteWater,
  listWater,
  undoLastWater,
  updateWater,
} from '@/db/repositories/water-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { isValidIsoDate } from '@/domain/dates';
import { formatMl } from '@/domain/format';
import type { IsoDate } from '@/domain/types';
import { waterTotal } from '@/domain/water';
import { spacing } from '@/theme/tokens';

/** Params (optional): `date`, the day to show. */
export default function WaterScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const ctx = useDbContext();
  const today = todayIso();
  const [date, setDate] = useState<IsoDate>(
    params.date && isValidIsoDate(params.date) ? params.date : today,
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formVersion, setFormVersion] = useState(0);

  const { data, error, reload } = useScreenQuery(async ({ db }) => ({
    logs: await listWater(db, date),
    plan: await getPlanInEffect(db, date),
  }));

  // The loader above reads `date`, so a new date needs a new load.
  const showDate = (next: IsoDate) => {
    setDate(next);
    setEditingId(null);
    reload();
  };

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load water: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const { logs, plan } = data;
  const editing = logs.find((log) => log.id === editingId) ?? null;

  /** After saving, show the day the entry went to. */
  const saved = (savedDate: IsoDate) => {
    setEditingId(null);
    setFormVersion((version) => version + 1);
    if (savedDate !== date) setDate(savedDate);
    reload();
  };

  return (
    <Screen>
      <DayNavigator date={date} today={today} onChange={showDate} />

      <WaterCard
        totalMl={waterTotal(logs)}
        targetMl={plan?.waterMl ?? null}
        canUndo={logs.length > 0}
        onAdd={async (ml) => {
          await addWater(ctx, { date, time: nowTime(), ml });
          reload();
        }}
        onUndo={async () => {
          await undoLastWater(ctx, date);
          reload();
        }}
      />

      <WaterForm
        key={editing ? editing.id : `new-${formVersion}-${date}`}
        initial={editing}
        date={date}
        today={today}
        onSubmit={async (values) => {
          if (editing) await updateWater(ctx, editing.id, values);
          else await addWater(ctx, values);
          saved(values.date);
        }}
        onDelete={
          editing
            ? async () => {
                await deleteWater(ctx, editing.id);
                setEditingId(null);
                reload();
              }
            : undefined
        }
        onCancel={editing ? () => setEditingId(null) : undefined}
      />

      <Card title="History">
        {logs.length === 0 ? (
          <ThemedText themeColor="textSecondary">No entries on this day.</ThemedText>
        ) : (
          logs.map((log) => (
            <Pressable
              key={log.id}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${log.ml} ml at ${log.time}`}
              onPress={() => setEditingId(log.id)}
              style={styles.row}
            >
              <ThemedText>{log.time}</ThemedText>
              <View style={styles.amount}>
                <ThemedText type="smallBold">{formatMl(log.ml)} ml</ThemedText>
                <ThemedText type="small" themeColor={log.id === editingId ? 'primarySoft' : 'textSecondary'}>
                  {log.id === editingId ? 'Editing' : 'Tap to edit'}
                </ThemedText>
              </View>
            </Pressable>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.two,
  },
  amount: {
    alignItems: 'flex-end',
  },
});
