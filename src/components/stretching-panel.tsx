import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { todayIso } from '@/components/local-date';
import { MonthCalendar } from '@/components/month-calendar';
import { MonthNavigator } from '@/components/month-navigator';
import { StretchLogModal } from '@/components/stretch-log-modal';
import { ThemedText } from '@/components/themed-text';
import { useCollapseOnLeave } from '@/components/use-collapse-on-leave';
import { dayCountMarks } from '@/components/workout-marks';
import {
  deleteStretchLog,
  listStretchLogs,
  listStretchRoutines,
  saveStretchLog,
} from '@/db/repositories/stretch-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { formatDisplayDate, monthBounds, monthName, monthOf } from '@/domain/dates';
import {
  describeStretchLog,
  stretchCountLabel,
  stretchedDays,
  stretchedDaysLabel,
} from '@/domain/stretching-summary';
import type { StretchLog, StretchRoutine, YearMonth } from '@/domain/types';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** Which log is open in the pop-up. With `choose`, the pop-up lets the user pick the routine. */
type Logging = { routine: StretchRoutine; log: StretchLog | null; choose?: boolean };

/** Stretching: the month, the routines and the history. It does not count as a workout. */
export function StretchingPanel() {
  const router = useRouter();
  const theme = useTheme();
  const ctx = useDbContext();
  const today = todayIso();
  const [month, setMonth] = useState<YearMonth>(monthOf(today));
  const [showArchived, setShowArchived] = useState(false);
  const [logging, setLogging] = useState<Logging | null>(null);
  const [expanded, setExpanded] = useState(false);

  const { data, error, reload } = useScreenQuery(async ({ db }) => {
    const { first, last } = monthBounds(month);
    return {
      routines: await listStretchRoutines(db, { includeArchived: true }),
      logs: await listStretchLogs(db, { from: first, to: last }),
    };
  });

  useCollapseOnLeave('workouts', () => {
    setExpanded(false);
    setShowArchived(false);
  });

  // The loader above reads `month`, so a new month needs a new load.
  const changeMonth = (next: YearMonth) => {
    setMonth(next);
    reload();
  };

  if (error) {
    return <ThemedText themeColor="accentSoft">Could not load stretching: {error}</ThemedText>;
  }
  if (!data) return null;

  const { routines, logs } = data;
  const routinesById = new Map(routines.map((routine) => [routine.id, routine]));
  const listed = routines.filter((routine) => routine.archived === showArchived);
  const activeRoutines = routines.filter((routine) => !routine.archived);

  /** Opens the pop-up on the first routine, or the routine form when there is none. */
  const startLog = () => {
    if (activeRoutines.length === 0) router.push('/stretching/new');
    else setLogging({ routine: activeRoutines[0], log: null, choose: true });
  };

  const saveLog = async (values: Parameters<typeof saveStretchLog>[2]) => {
    if (!logging) return;
    await saveStretchLog(ctx, logging.routine.id, values, logging.log?.id);
    setLogging(null);
    // Show the month of the log, which may be a past one.
    setMonth(monthOf(values.date));
    reload();
  };

  return (
    <>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="Log stretching" onPress={startLog} />
        </View>
        <View style={styles.action}>
          <Button title="+ New routine" variant="secondary" onPress={() => router.push('/stretching/new')} />
        </View>
      </View>

      <MonthNavigator month={month} lastMonth={monthOf(today)} onChange={changeMonth} />
      <Card>
        <ThemedText type="smallBold">
          {monthName(month)}, {stretchedDaysLabel(stretchedDays(logs))}
        </ThemedText>
        <MonthCalendar month={month} marks={dayCountMarks(logs, stretchCountLabel)} today={today} />
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`My routines, ${activeRoutines.length}`}
        onPress={() => setExpanded((value) => !value)}
      >
        <Card>
          <View style={styles.listHeader}>
            <ThemedText type="subtitle">My routines ({activeRoutines.length})</ThemedText>
            <SymbolView
              name={{ android: expanded ? 'expand_less' : 'expand_more' }}
              size={28}
              tintColor={theme.text}
            />
          </View>
        </Card>
      </Pressable>

      {expanded ? (
        <>
          <View style={styles.listHeader}>
            <ThemedText type="small" themeColor="textSecondary">
              {showArchived ? 'Archived routines' : 'Tap a name to edit it.'}
            </ThemedText>
            <Chip label="Archived" selected={showArchived} onPress={() => setShowArchived((value) => !value)} />
          </View>
          {listed.length === 0 ? (
            <ThemedText themeColor="textSecondary">
              {showArchived ? 'No archived routines.' : 'No routines yet. Create your first one.'}
            </ThemedText>
          ) : (
            listed.map((routine) => (
              <Card key={routine.id}>
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${routine.name}`}
                    onPress={() => router.push({ pathname: '/stretching/[id]', params: { id: routine.id } })}
                    style={styles.info}
                  >
                    <ThemedText>{routine.name}</ThemedText>
                    {routine.note ? (
                      <ThemedText type="small" themeColor="textSecondary">
                        {routine.note}
                      </ThemedText>
                    ) : null}
                  </Pressable>
                  {routine.archived ? null : (
                    <Button title="Log" onPress={() => setLogging({ routine, log: null })} />
                  )}
                </View>
              </Card>
            ))
          )}
        </>
      ) : null}

      <ThemedText type="subtitle">History</ThemedText>
      {logs.length === 0 ? (
        <ThemedText themeColor="textSecondary">Nothing logged in {monthName(month)}.</ThemedText>
      ) : (
        logs.map((log) => {
          const routine = routinesById.get(log.routineId);
          const duration = describeStretchLog(log);
          return (
            <Card key={log.id}>
              <View style={styles.row}>
                <View style={styles.info}>
                  <ThemedText>
                    {formatDisplayDate(log.date)} · {routine?.name ?? 'Stretching'}
                  </ThemedText>
                  {duration ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {duration}
                    </ThemedText>
                  ) : null}
                  {log.note ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {log.note}
                    </ThemedText>
                  ) : null}
                </View>
                {routine ? (
                  <Button title="Edit" variant="secondary" onPress={() => setLogging({ routine, log })} />
                ) : null}
              </View>
            </Card>
          );
        })
      )}

      {logging ? (
        <StretchLogModal
          routine={logging.routine}
          choices={
            logging.choose
              ? {
                  routines: activeRoutines,
                  onChoose: (id) =>
                    setLogging((current) =>
                      current ? { ...current, routine: routinesById.get(id)! } : current,
                    ),
                }
              : undefined
          }
          initial={logging.log}
          today={today}
          onSubmit={saveLog}
          onDelete={
            logging.log
              ? async () => {
                  await deleteStretchLog(ctx, logging.log!.id);
                  setLogging(null);
                  reload();
                }
              : undefined
          }
          onClose={() => setLogging(null)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  action: {
    flex: 1,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.three,
  },
  info: {
    flex: 1,
    gap: spacing.half,
  },
});
