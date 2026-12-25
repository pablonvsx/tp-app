import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Fragment, useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CategoryBadge } from '@/components/category-badge';
import { ChipGroup } from '@/components/chip';
import { confirmDialog } from '@/components/confirm-dialog';
import { DayNavigator } from '@/components/day-navigator';
import { HabitCheckRow } from '@/components/habit-check-row';
import { HabitCommentModal } from '@/components/habit-comment-modal';
import { todayIso } from '@/components/local-date';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useCollapseOnLeave } from '@/components/use-collapse-on-leave';
import { useDateParam } from '@/components/use-date-param';
import { listHabitCategories } from '@/db/repositories/habit-category-repository';
import { listChecks, setHabitComment, setHabitState } from '@/db/repositories/habit-check-repository';
import { listHabits, setHabitArchived } from '@/db/repositories/habit-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { groupByCategory } from '@/domain/habit-groups';
import { habitsDueOn, streaks } from '@/domain/habit-stats';
import type { Habit, HabitCheck, HabitState, IsoDate } from '@/domain/types';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const ALL = 'all';

export default function HabitsScreen() {
  const router = useRouter();
  const ctx = useDbContext();
  const theme = useTheme();
  const today = todayIso();
  const [date, setDate] = useState<IsoDate>(today);
  const [filter, setFilter] = useState<string>(ALL);
  const [commenting, setCommenting] = useState<{ habit: Habit; check: HabitCheck } | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  // Categories start collapsed. The opened ones stay open while the app is open.
  const [expandedGroups, setExpandedGroups] = useState<ReadonlySet<string>>(new Set());

  const { data, error, reload } = useScreenQuery(async ({ db }) => ({
    categories: await listHabitCategories(db),
    // Archived ones included, to list them for restoring.
    habits: await listHabits(db, { includeArchived: true }),
    // Every mark up to the day being viewed: the streaks need them, not only the day's.
    checks: await listChecks(db, { to: date }),
  }));

  // The loader above reads `date`, so a new date needs a new load.
  const changeDate = useCallback(
    (next: IsoDate) => {
      setDate(next);
      reload();
    },
    [reload],
  );
  useDateParam(changeDate);
  useCollapseOnLeave('habits', () => setShowArchived(false));

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load habits: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const { categories, habits, checks } = data;
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const activeFilter = filter === ALL || categoriesById.has(filter) ? filter : ALL;
  const inFilter = (habit: Habit) => activeFilter === ALL || habit.categoryId === activeFilter;
  const due = habitsDueOn(habits, date).filter(inFilter);
  const archived = habits.filter((habit) => habit.archived && inFilter(habit));
  const hasActive = habits.some((habit) => !habit.archived);

  const checksByHabit = new Map<string, HabitCheck[]>();
  for (const check of checks) {
    checksByHabit.set(check.habitId, [...(checksByHabit.get(check.habitId) ?? []), check]);
  }

  const toggleGroup = (key: string) => {
    const next = new Set(expandedGroups);
    if (!next.delete(key)) next.add(key);
    setExpandedGroups(next);
  };

  const mark = async (habit: Habit, current: HabitCheck | undefined, next: HabitState | null) => {
    if (next === null && current?.comment) {
      const confirmed = await confirmDialog({
        title: 'Clear this mark?',
        message: 'The note of the day is deleted with it.',
        confirm: 'Clear',
        destructive: true,
      });
      if (!confirmed) return;
    }
    await setHabitState(ctx, habit.id, date, next);
    reload();
  };

  const restore = async (habit: Habit) => {
    await setHabitArchived(ctx, habit.id, false);
    reload();
  };

  const openHabit = (habit: Habit) => router.push({ pathname: '/habit/[id]', params: { id: habit.id } });

  return (
    <Screen>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="Categories" variant="secondary" onPress={() => router.push('/habit-categories')} />
        </View>
        <View style={styles.action}>
          <Button title="+ New" onPress={() => router.push('/habit/new')} />
        </View>
      </View>

      {categories.length > 0 ? (
        <ChipGroup
          compact
          options={[{ value: ALL, label: 'All' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
          value={activeFilter}
          onChange={setFilter}
        />
      ) : null}

      <DayNavigator date={date} today={today} onChange={changeDate} />

      {categories.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          Habits are grouped by category. Create your first category, then add habits.
        </ThemedText>
      ) : due.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          {hasActive ? 'No habits to check on this day.' : 'No habits yet. Tap "+ New".'}
        </ThemedText>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Tap a name to see the habit. Tap a mark again to clear it.
          </ThemedText>
          {groupByCategory(due, categories).map((group) => {
            const key = group.category?.id ?? '';
            const name = group.category?.name ?? 'No category';
            const expanded = expandedGroups.has(key);
            const marked = group.habits.filter((habit) =>
              checksByHabit.get(habit.id)?.some((entry) => entry.date === date),
            ).length;
            return (
              <Fragment key={key}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  accessibilityLabel={`${name}, ${marked} of ${group.habits.length} marked`}
                  onPress={() => toggleGroup(key)}
                  style={styles.groupHeader}
                >
                  <CategoryBadge
                    color={group.category?.color ?? ''}
                    icon={group.category?.icon ?? null}
                    size={28}
                  />
                  <ThemedText type="subtitle" style={styles.action}>
                    {name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {marked}/{group.habits.length}
                  </ThemedText>
                  <SymbolView
                    name={{ android: expanded ? 'expand_less' : 'expand_more' }}
                    size={28}
                    tintColor={theme.text}
                  />
                </Pressable>

                {expanded
                  ? group.habits.map((habit) => {
                      const marks = checksByHabit.get(habit.id) ?? [];
                      const check = marks.find((entry) => entry.date === date);
                      return (
                        <HabitCheckRow
                          key={habit.id}
                          habit={habit}
                          streak={streaks(marks, date).current}
                          state={check?.state ?? null}
                          hasComment={Boolean(check?.comment)}
                          onMark={(next) => mark(habit, check, next)}
                          onOpen={() => openHabit(habit)}
                          onComment={() => check && setCommenting({ habit, check })}
                        />
                      );
                    })
                  : null}
              </Fragment>
            );
          })}
        </>
      )}

      {archived.length > 0 ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showArchived }}
            accessibilityLabel={`Archived habits, ${archived.length}`}
            onPress={() => setShowArchived((value) => !value)}
          >
            <Card>
              <View style={styles.row}>
                <ThemedText type="subtitle">Archived habits ({archived.length})</ThemedText>
                <SymbolView
                  name={{ android: showArchived ? 'expand_less' : 'expand_more' }}
                  size={28}
                  tintColor={theme.text}
                />
              </View>
            </Card>
          </Pressable>

          {showArchived
            ? archived.map((habit) => {
                const category = categoriesById.get(habit.categoryId);
                return (
                  <Card key={habit.id}>
                    <View style={styles.row}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${habit.name}`}
                        onPress={() => openHabit(habit)}
                        style={styles.habit}
                      >
                        <CategoryBadge color={category?.color ?? ''} icon={category?.icon ?? null} size={28} />
                        <View style={styles.action}>
                          <ThemedText>{habit.name}</ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {category?.name ?? 'No category'}
                          </ThemedText>
                        </View>
                      </Pressable>
                      <Button title="Restore" variant="secondary" onPress={() => restore(habit)} />
                    </View>
                  </Card>
                );
              })
            : null}
        </>
      ) : null}

      {commenting ? (
        <HabitCommentModal
          habitName={commenting.habit.name}
          date={date}
          initial={commenting.check.comment}
          onSubmit={async (comment) => {
            await setHabitComment(ctx, commenting.habit.id, date, comment);
            setCommenting(null);
            reload();
          }}
          onClose={() => setCommenting(null)}
        />
      ) : null}
    </Screen>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.three,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.three,
    minHeight: 44,
  },
  habit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.three,
  },
});
