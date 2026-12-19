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
import { workoutKindLabel } from '@/components/options';
import { ThemedText } from '@/components/themed-text';
import { useCollapseOnLeave } from '@/components/use-collapse-on-leave';
import { WorkoutLogModal } from '@/components/workout-log-modal';
import { workoutMarks } from '@/components/workout-marks';
import { listMeasurements } from '@/db/repositories/measurement-repository';
import {
  deleteWorkoutLog,
  listWorkoutLogs,
  listWorkouts,
  saveWorkoutLog,
} from '@/db/repositories/workout-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { formatDisplayDate, monthBounds, monthName, monthOf } from '@/domain/dates';
import { weightOn } from '@/domain/balance';
import type { Workout, WorkoutLog, YearMonth } from '@/domain/types';
import { workoutEnergy } from '@/domain/workout-energy';
import { describeWorkoutLog } from '@/domain/workout-metrics';
import { workoutCountLabel } from '@/domain/workouts-summary';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * Which log is open in the pop-up: a new one for a workout, or an existing one. With `choose`,
 * the pop-up lets the user pick the workout.
 */
type Logging = { workout: Workout; log: WorkoutLog | null; choose?: boolean };

/** Strength and cardio: the month, the list of workouts and the history. */
export function WorkoutsPanel() {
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
      workouts: await listWorkouts(db, { includeArchived: true }),
      logs: await listWorkoutLogs(db, { from: first, to: last }),
      measurements: await listMeasurements(db),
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
    return <ThemedText themeColor="accentSoft">Could not load workouts: {error}</ThemedText>;
  }
  if (!data) return null;

  const { workouts, logs, measurements } = data;
  const workoutsById = new Map(workouts.map((workout) => [workout.id, workout]));
  const listed = workouts.filter((workout) => workout.archived === showArchived);
  const marks = workoutMarks(logs, workouts);
  const activeWorkouts = workouts.filter((workout) => !workout.archived);

  /** Opens the pop-up on the first workout, or the workout form when there is none. */
  const startLog = () => {
    if (activeWorkouts.length === 0) router.push('/workout/new');
    else setLogging({ workout: activeWorkouts[0], log: null, choose: true });
  };

  const saveLog = async (values: Parameters<typeof saveWorkoutLog>[2]) => {
    if (!logging) return;
    await saveWorkoutLog(ctx, logging.workout.id, values, logging.log?.id);
    setLogging(null);
    // Show the month of the log, which may be a past one.
    setMonth(monthOf(values.date));
    reload();
  };

  return (
    <>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="Log workout" onPress={startLog} />
        </View>
        <View style={styles.action}>
          <Button title="+ New workout" variant="secondary" onPress={() => router.push('/workout/new')} />
        </View>
      </View>

      <MonthNavigator month={month} lastMonth={monthOf(today)} onChange={changeMonth} />
      <Card>
        <ThemedText type="smallBold">
          {monthName(month)}, {workoutCountLabel(logs.length)}
        </ThemedText>
        <MonthCalendar month={month} marks={marks} today={today} />
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`My workouts, ${activeWorkouts.length}`}
        onPress={() => setExpanded((value) => !value)}
      >
        <Card>
          <View style={styles.listHeader}>
            <ThemedText type="subtitle">My workouts ({activeWorkouts.length})</ThemedText>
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
              {showArchived ? 'Archived workouts' : 'Tap a name to edit it.'}
            </ThemedText>
            <Chip label="Archived" selected={showArchived} onPress={() => setShowArchived((value) => !value)} />
          </View>
          {listed.length === 0 ? (
            <ThemedText themeColor="textSecondary">
              {showArchived ? 'No archived workouts.' : 'No workouts yet. Create your first one.'}
            </ThemedText>
          ) : (
            listed.map((workout) => (
              <Card key={workout.id}>
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${workout.name}`}
                    onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}
                    style={styles.info}
                  >
                    <ThemedText>{workout.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {workoutKindLabel(workout)}
                    </ThemedText>
                  </Pressable>
                  {workout.archived ? null : (
                    <Button title="Log" onPress={() => setLogging({ workout, log: null })} />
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
          const workout = workoutsById.get(log.workoutId);
          const energy = workout ? workoutEnergy(log, workout, weightOn(measurements, log.date)) : null;
          return (
            <Card key={log.id}>
              <View style={styles.row}>
                <View style={styles.info}>
                  <ThemedText>
                    {formatDisplayDate(log.date)} · {workout?.name ?? 'Workout'}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {describeWorkoutLog({ cardioMode: workout?.cardioMode ?? null }, log, energy)}
                  </ThemedText>
                  {workout && !energy ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      Log a weight on or before this date to estimate calories.
                    </ThemedText>
                  ) : null}
                  {log.note ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {log.note}
                    </ThemedText>
                  ) : null}
                </View>
                {workout ? (
                  <Button title="Edit" variant="secondary" onPress={() => setLogging({ workout, log })} />
                ) : null}
              </View>
            </Card>
          );
        })
      )}

      {logging ? (
        <WorkoutLogModal
          workout={logging.workout}
          choices={
            logging.choose
              ? {
                  workouts: activeWorkouts,
                  onChoose: (id) =>
                    setLogging((current) =>
                      current ? { ...current, workout: workoutsById.get(id)! } : current,
                    ),
                }
              : undefined
          }
          initial={logging.log}
          today={today}
          weighIns={measurements}
          onSubmit={saveLog}
          onDelete={
            logging.log
              ? async () => {
                  await deleteWorkoutLog(ctx, logging.log!.id);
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
