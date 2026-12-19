import { useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { CategoryBadge } from '@/components/category-badge';
import { ChartLegend } from '@/components/chart-legend';
import { HABIT_STATE_OPTIONS } from '@/components/habit-state';
import { StatRow } from '@/components/stat-row';
import { ThemedText } from '@/components/themed-text';
import type { ProgressData } from '@/db/progress-data';
import { formatPercent } from '@/domain/habit-stats';
import { habitsSummary, type HeatCell } from '@/domain/progress-habits';
import { datesIn, periodRange, type Period } from '@/domain/progress-period';
import type { IsoDate } from '@/domain/types';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** The heat map shows at most this many of the last days of the period. */
const HEAT_DAYS = 90;

export function ProgressHabitsSection({
  data,
  today,
  period,
}: {
  data: ProgressData;
  today: IsoDate;
  period: Period;
}) {
  const theme = useTheme();
  const range = periodRange(period, today, data.firstDate);
  const summary = habitsSummary({ ...data, dates: datesIn(range), today });

  if (summary.habits.length === 0) {
    return <ThemedText themeColor="textSecondary">No habits yet. Create them in the Habits tab.</ThemedText>;
  }

  const cellStyle = (cell: HeatCell) => {
    if (cell === 'none') return null;
    if (cell === 'empty') return { borderWidth: 1, borderColor: theme.border };
    return { backgroundColor: theme[HABIT_STATE_OPTIONS.find((option) => option.value === cell)!.color] };
  };

  return (
    <>
      <Card title="Completion">
        <StatRow
          label="All habits"
          value={formatPercent(summary.rate)}
          detail={`${summary.done} done, ${summary.notDone} not done`}
        />
        {summary.categories.map((category) => (
          <View key={category.categoryId} style={styles.categoryRow}>
            <CategoryBadge color={category.color} icon={null} size={12} />
            <View style={styles.grow}>
              <StatRow label={category.name} value={formatPercent(category.rate)} />
            </View>
          </View>
        ))}
      </Card>

      <Card title="Day by day">
        {summary.habits.map((habit) => {
          const cells = habit.cells.slice(-HEAT_DAYS);
          return (
            <View key={habit.habitId} style={styles.habit}>
              <ThemedText>{habit.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatPercent(habit.rate)} · streak {habit.currentStreak}, longest {habit.longestStreak}
              </ThemedText>
              <RecentFirstScroll>
                <View
                  accessible
                  accessibilityLabel={`${habit.name}: ${habit.done} done, ${habit.notDone} not done`}
                  style={styles.cells}
                >
                  {cells.map((cell, index) => (
                    <View key={index} style={[styles.cell, cellStyle(cell)]} />
                  ))}
                </View>
              </RecentFirstScroll>
            </View>
          );
        })}
        <ChartLegend
          items={[
            ...HABIT_STATE_OPTIONS.map((option) => ({ label: option.label, color: option.color })),
            { label: 'Not checked', color: 'textSecondary', outline: true },
          ]}
        />
      </Card>
    </>
  );
}

/** A horizontal scroll that opens at its end, where the most recent days are. */
function RecentFirstScroll({ children }: { children: React.ReactNode }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
  },
  grow: {
    flex: 1,
  },
  habit: {
    gap: spacing.one,
  },
  cells: {
    flexDirection: 'row',
    gap: spacing.half,
  },
  cell: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
});
