import { useNavigation, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useLayoutEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DietSummaryCard } from '@/components/diet-summary-card';
import { FactorSuggestionCard } from '@/components/factor-suggestion-card';
import { nowTime, todayIso } from '@/components/local-date';
import { MenuModal } from '@/components/menu-modal';
import { RecentPhaseCard } from '@/components/recent-phase-card';
import { Screen } from '@/components/screen';
import { StretchLogModal } from '@/components/stretch-log-modal';
import { ThemedText } from '@/components/themed-text';
import { WaterCard } from '@/components/water-card';
import { WorkoutLogModal } from '@/components/workout-log-modal';
import { YesterdayReview } from '@/components/yesterday-review';
import { setDayCompleted } from '@/db/repositories/day-repository';
import { answerSuggestion } from '@/db/repositories/factor-answer';
import { saveStretchLog } from '@/db/repositories/stretch-repository';
import { addWater, undoLastWater } from '@/db/repositories/water-repository';
import { saveWorkoutLog } from '@/db/repositories/workout-repository';
import { loadToday } from '@/db/today-data';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { weightOn } from '@/domain/balance';
import { formatDisplayDate } from '@/domain/dates';
import { describeCategoryHabits } from '@/domain/habit-summary';
import { describeStretchLog } from '@/domain/stretching-summary';
import { waterTotal } from '@/domain/water';
import { workoutEnergy } from '@/domain/workout-energy';
import { describeWorkoutLog } from '@/domain/workout-metrics';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export default function TodayScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const ctx = useDbContext();
  const theme = useTheme();
  const today = todayIso();
  const [menu, setMenu] = useState<'header' | 'add' | null>(null);
  /** The id of the workout being logged in the pop-up. */
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  /** The id of the stretching routine being logged in the pop-up. */
  const [stretchingId, setStretchingId] = useState<string | null>(null);
  const { data, error, reload } = useScreenQuery(({ db }) => loadToday(db, today));

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Menu"
          onPress={() => setMenu('header')}
          hitSlop={spacing.two}
          style={styles.headerButton}
        >
          <SymbolView name={{ android: 'menu' }} size={24} tintColor={theme.text} />
        </Pressable>
      ),
    });
  }, [navigation, theme]);

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load today: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const workoutsById = new Map(data.workouts.map((workout) => [workout.id, workout]));
  const activeWorkouts = data.workouts.filter((workout) => !workout.archived);
  const logging = activeWorkouts.find((workout) => workout.id === loggingId) ?? null;
  const routinesById = new Map(data.stretchRoutines.map((routine) => [routine.id, routine]));
  const activeRoutines = data.stretchRoutines.filter((routine) => !routine.archived);
  const stretching = activeRoutines.find((routine) => routine.id === stretchingId) ?? null;
  const habitsLeft = data.habitSummary.reduce((sum, category) => sum + category.left, 0);

  /** Opens the pop-up on the first workout, or the workout form when there is none. */
  const startWorkoutLog = () => {
    if (activeWorkouts.length === 0) router.push('/workout/new');
    else setLoggingId(activeWorkouts[0].id);
  };

  const startStretchLog = () => {
    if (activeRoutines.length === 0) router.push('/stretching/new');
    else setStretchingId(activeRoutines[0].id);
  };

  const openHabits = (date: string) => router.push({ pathname: '/habits', params: { date } });

  const openWater = () => router.push({ pathname: '/water', params: { date: today } });

  return (
    <View style={styles.container}>
      <Screen>
        <ThemedText type="subtitle">{formatDisplayDate(today)}</ThemedText>

        {data.pending ? (
          <Card>
            <View style={styles.cardHeader}>
              <ThemedText style={styles.bannerText}>Yesterday still has pending items</ThemedText>
              <Button title="Review" variant="secondary" onPress={() => setReviewing(true)} />
            </View>
          </Card>
        ) : null}

        {data.suggestion ? (
          <FactorSuggestionCard
            suggestion={data.suggestion}
            onAnswer={async (answer) => {
              await answerSuggestion(ctx, answer, today);
              reload();
            }}
          />
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Recent phase, open progress"
          onPress={() => router.push('/progress')}
        >
          <RecentPhaseCard phase={data.recent} />
        </Pressable>

        <DietSummaryCard
          plan={data.plan}
          eaten={data.eaten}
          balance={data.balance}
          completed={data.completed}
          onSetUpPlan={() => router.push('/plan')}
        />

        <WaterCard
          totalMl={waterTotal(data.water)}
          targetMl={data.plan?.waterMl ?? null}
          canUndo={data.water.length > 0}
          onAdd={async (ml) => {
            await addWater(ctx, { date: today, time: nowTime(), ml });
            reload();
          }}
          onUndo={async () => {
            await undoLastWater(ctx, today);
            reload();
          }}
          onOpenHistory={openWater}
        />

        <Card title="Workouts">
          {data.workoutLogs.length === 0 ? (
            <ThemedText themeColor="textSecondary">No workout today.</ThemedText>
          ) : (
            data.workoutLogs.map((log) => {
              const workout = workoutsById.get(log.workoutId);
              const energy = workout
                ? workoutEnergy(log, workout, weightOn(data.measurements, log.date))
                : null;
              return (
                <View key={log.id}>
                  <ThemedText>{workout?.name ?? 'Workout'}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {describeWorkoutLog({ cardioMode: workout?.cardioMode ?? null }, log, energy)}
                  </ThemedText>
                </View>
              );
            })
          )}
          <Button title="Log" variant="secondary" onPress={startWorkoutLog} />
        </Card>

        <Card title="Stretching">
          {data.stretchLogs.length === 0 ? (
            <ThemedText themeColor="textSecondary">No stretching today.</ThemedText>
          ) : (
            data.stretchLogs.map((log) => {
              const detail = [describeStretchLog(log), log.note].filter(Boolean).join(' · ');
              return (
                <View key={log.id}>
                  <ThemedText>{routinesById.get(log.routineId)?.name ?? 'Stretching'}</ThemedText>
                  {detail ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {detail}
                    </ThemedText>
                  ) : null}
                </View>
              );
            })
          )}
          <Button title="Log" variant="secondary" onPress={startStretchLog} />
        </Card>

        <Pressable accessibilityRole="button" accessibilityLabel="Open habits" onPress={() => openHabits(today)}>
          <Card>
            <View style={styles.cardHeader}>
              <ThemedText type="subtitle">Habits</ThemedText>
              <ThemedText themeColor="primarySoft">
                {data.habitSummary.length === 0 ? 'Open' : `${habitsLeft} left`}
              </ThemedText>
            </View>
            {data.habitSummary.length === 0 ? (
              <ThemedText themeColor="textSecondary">No habits to check today.</ThemedText>
            ) : (
              data.habitSummary.map((category) => (
                <View key={category.categoryId} style={styles.cardHeader}>
                  <ThemedText type="small">{category.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {describeCategoryHabits(category)}
                  </ThemedText>
                </View>
              ))
            )}
          </Card>
        </Pressable>

        <Button
          title={data.completed ? 'Day marked as complete. Undo' : 'Mark day as complete'}
          variant={data.completed ? 'secondary' : 'primary'}
          onPress={async () => {
            await setDayCompleted(ctx, today, !data.completed);
            reload();
          }}
        />
        {/* Room so the floating button does not cover the last one. */}
        <View style={styles.spacer} />
      </Screen>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Log something"
        onPress={() => setMenu('add')}
        style={({ pressed }) => [styles.add, { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 }]}
      >
        <SymbolView name={{ android: 'add' }} size={28} tintColor={theme.onPrimary} />
      </Pressable>

      {reviewing && data.pending ? (
        <YesterdayReview
          pending={data.pending}
          onOpenHabits={() => {
            setReviewing(false);
            openHabits(data.pending!.date);
          }}
          onSeeMeals={() => {
            setReviewing(false);
            router.push({ pathname: '/diet', params: { date: data.pending!.date } });
          }}
          onMarkComplete={async () => {
            const { date, uncheckedHabits } = data.pending!;
            await setDayCompleted(ctx, date, true);
            // Nothing left to review: close, so the panel does not come back on its own.
            if (uncheckedHabits === 0) setReviewing(false);
            reload();
          }}
          onClose={() => setReviewing(false)}
        />
      ) : null}

      {menu === 'header' ? (
        <MenuModal
          title="Menu"
          items={[
            { label: 'Progress', onPress: () => router.push('/progress') },
            { label: 'Settings', onPress: () => router.push('/settings') },
          ]}
          onClose={() => setMenu(null)}
        />
      ) : null}
      {menu === 'add' ? (
        <MenuModal
          title="Log"
          items={[
            { label: 'Meal', onPress: () => router.push({ pathname: '/meals/new', params: { date: today } }) },
            { label: 'Workout', onPress: startWorkoutLog },
            { label: 'Stretching', onPress: startStretchLog },
            { label: 'Water', onPress: openWater },
            { label: 'Weight or measurements', onPress: () => router.push('/measurements/new') },
          ]}
          onClose={() => setMenu(null)}
        />
      ) : null}

      {logging ? (
        <WorkoutLogModal
          workout={logging}
          choices={{ workouts: activeWorkouts, onChoose: setLoggingId }}
          initial={null}
          today={today}
          weighIns={data.measurements}
          onSubmit={async (values) => {
            await saveWorkoutLog(ctx, logging.id, values);
            setLoggingId(null);
            reload();
          }}
          onClose={() => setLoggingId(null)}
        />
      ) : null}

      {stretching ? (
        <StretchLogModal
          routine={stretching}
          choices={{ routines: activeRoutines, onChoose: setStretchingId }}
          initial={null}
          today={today}
          onSubmit={async (values) => {
            await saveStretchLog(ctx, stretching.id, values);
            setStretchingId(null);
            reload();
          }}
          onClose={() => setStretchingId(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerButton: {
    marginRight: spacing.three,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.two,
  },
  bannerText: {
    flex: 1,
  },
  spacer: {
    height: spacing.four,
  },
  add: {
    position: 'absolute',
    right: spacing.three,
    bottom: spacing.three,
    width: 56,
    height: 56,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
