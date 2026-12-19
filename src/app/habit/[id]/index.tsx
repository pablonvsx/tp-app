import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CategoryBadge } from '@/components/category-badge';
import { habitStateOption, HABIT_STATE_OPTIONS } from '@/components/habit-state';
import { todayIso } from '@/components/local-date';
import { MonthCalendar, type CalendarMark } from '@/components/month-calendar';
import { MonthNavigator } from '@/components/month-navigator';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { getHabitCategory } from '@/db/repositories/habit-category-repository';
import { listChecks } from '@/db/repositories/habit-check-repository';
import { getHabit } from '@/db/repositories/habit-repository';
import { useScreenQuery } from '@/db/use-db-context';
import { formatDisplayDate, formatMonth, monthOf } from '@/domain/dates';
import { formatPercent, monthCompletionRate, streaks } from '@/domain/habit-stats';
import { formatReminderDays } from '@/domain/reminder-days';
import type { IsoDate, YearMonth } from '@/domain/types';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export default function HabitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const today = todayIso();
  const [month, setMonth] = useState<YearMonth>(monthOf(today));
  const { data } = useScreenQuery(async ({ db }) => {
    const habit = await getHabit(db, id);
    return {
      habit,
      category: habit ? await getHabitCategory(db, habit.categoryId) : null,
      checks: habit ? await listChecks(db, { habitId: habit.id }) : [],
    };
  });

  if (!data) return null;

  const { habit, category, checks } = data;
  if (!habit) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This habit no longer exists.</ThemedText>
      </Screen>
    );
  }

  const { current, longest } = streaks(checks, today);
  const marks = new Map<IsoDate, CalendarMark>(
    checks.map((check) => {
      const option = habitStateOption(check.state);
      return [check.date, { fill: option.color, textColor: 'background', label: option.label.toLowerCase() }];
    }),
  );
  const commented = checks.filter((check) => check.comment).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Screen>
      <Stack.Screen options={{ title: habit.name }} />

      <Card>
        <View style={styles.header}>
          <CategoryBadge color={category?.color ?? ''} icon={category?.icon ?? null} />
          <View style={styles.grow}>
            <ThemedText type="subtitle">{habit.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {category?.name ?? 'No category'}
              {habit.archived ? ' · archived' : ''}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {habit.reminderTime
            ? `Reminder ${habit.reminderTime} · ${formatReminderDays(habit.reminderDays)}`
            : 'No reminder'}
        </ThemedText>
        {habit.why ? (
          <View>
            <ThemedText type="smallBold">Why?</ThemedText>
            <ThemedText>{habit.why}</ThemedText>
          </View>
        ) : null}
        {habit.description ? <ThemedText themeColor="textSecondary">{habit.description}</ThemedText> : null}
        <Button
          title="Edit"
          variant="secondary"
          onPress={() => router.push({ pathname: '/habit/[id]/edit', params: { id: habit.id } })}
        />
      </Card>

      <Card>
        <View style={styles.stats}>
          <Stat label="Current streak" value={String(current)} />
          <Stat label="Longest streak" value={String(longest)} />
          <Stat label={`In ${formatMonth(month).split(' ')[0]}`} value={formatPercent(monthCompletionRate(checks, month))} />
        </View>
      </Card>

      <MonthNavigator month={month} lastMonth={monthOf(today)} onChange={setMonth} />
      <Card>
        <MonthCalendar month={month} marks={marks} today={today} outlineEmpty />
        <View style={styles.legend}>
          {HABIT_STATE_OPTIONS.map((option) => (
            <View key={option.value} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: theme[option.color] }]} />
              <ThemedText type="small" themeColor="textSecondary">
                {option.label}
              </ThemedText>
            </View>
          ))}
          <View style={styles.legendItem}>
            <View style={[styles.dot, { borderWidth: 1, borderColor: theme.border }]} />
            <ThemedText type="small" themeColor="textSecondary">
              Not checked
            </ThemedText>
          </View>
        </View>
      </Card>

      <ThemedText type="subtitle">Notes</ThemedText>
      {commented.length === 0 ? (
        <ThemedText themeColor="textSecondary">No notes yet.</ThemedText>
      ) : (
        commented.map((check) => (
          <Card key={check.id}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: theme[habitStateOption(check.state).color] }]} />
              <ThemedText type="smallBold">{formatDisplayDate(check.date)}</ThemedText>
            </View>
            <ThemedText>{check.comment}</ThemedText>
          </Card>
        ))
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="title">{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.three,
  },
  grow: {
    flex: 1,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.three,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.one,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
  },
});
