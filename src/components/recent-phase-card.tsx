import { StyleSheet, View } from 'react-native';

import { balanceColor, BALANCE_OPTIONS } from '@/components/balance-colors';
import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { weekdayOf } from '@/domain/dates';
import { formatPercent } from '@/domain/habit-stats';
import type { DietDay, RecentPhase } from '@/domain/recent-phase';
import { workoutCountLabel } from '@/domain/workouts-summary';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const WEEKDAY_LETTERS = 'SMTWTFS';

/** The previous seven days at a glance: diet balance, workouts, stretching and habits. */
export function RecentPhaseCard({ phase }: { phase: RecentPhase }) {
  const theme = useTheme();

  const dietDot = (day: DietDay) => {
    if (day.balance === null) return { borderWidth: 1, borderColor: theme.border };
    const color = theme[balanceColor(day.balance)];
    // An incomplete day is an outline only, in the color of its balance.
    return day.completed ? { backgroundColor: color } : { borderWidth: 2, borderColor: color };
  };

  const dietLabel = (day: DietDay) => {
    const balance = BALANCE_OPTIONS.find((option) => option.kind === day.balance)?.label ?? 'No data';
    return `${day.date}: ${balance}${day.completed ? '' : ', incomplete'}`;
  };

  return (
    <Card title="Recent phase">
      <View style={styles.cells}>
        {phase.diet.map((day) => (
          <View key={day.date} style={styles.cell}>
            <ThemedText type="small" themeColor="textSecondary">
              {WEEKDAY_LETTERS[weekdayOf(day.date)]}
            </ThemedText>
          </View>
        ))}
      </View>

      <Row label="Diet" summary={phase.ratedMeals === 0 ? 'No rated meals' : `${phase.goodMeals}/${phase.ratedMeals} good`}>
        {phase.diet.map((day) => (
          <View key={day.date} style={styles.cell} accessible accessibilityLabel={dietLabel(day)}>
            <View style={[styles.dot, dietDot(day)]} />
          </View>
        ))}
      </Row>

      <Row label="Workouts" summary={workoutCountLabel(phase.workoutCount)}>
        {phase.trained.map((day) => (
          <View
            key={day.date}
            style={styles.cell}
            accessible
            accessibilityLabel={`${day.date}: ${day.trained ? 'trained' : 'no workout'}`}
          >
            <View
              style={[
                styles.dot,
                day.trained ? { backgroundColor: theme.primary } : { borderWidth: 1, borderColor: theme.border },
              ]}
            />
          </View>
        ))}
      </Row>

      <Row label="Stretching" summary={`${phase.stretchedDays} ${phase.stretchedDays === 1 ? 'day' : 'days'}`}>
        {phase.stretched.map((day) => (
          <View
            key={day.date}
            style={styles.cell}
            accessible
            accessibilityLabel={`${day.date}: ${day.stretched ? 'stretched' : 'no stretching'}`}
          >
            <View
              style={[
                styles.dot,
                day.stretched ? { backgroundColor: theme.primary } : { borderWidth: 1, borderColor: theme.border },
              ]}
            />
          </View>
        ))}
      </Row>

      <Row label="Habits" summary={formatPercent(phase.habitRate)}>
        {phase.habits.map((day) => (
          <View key={day.date} style={styles.cell}>
            <ThemedText type="small" themeColor={day.total === 0 ? 'textSecondary' : 'text'}>
              {day.total === 0 ? '–' : `${day.done}/${day.total}`}
            </ThemedText>
          </View>
        ))}
      </Row>

      <View style={styles.legend}>
        {BALANCE_OPTIONS.map((option) => (
          <View key={option.kind} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme[option.color] }]} />
            <ThemedText type="small" themeColor="textSecondary">
              {option.label}
            </ThemedText>
          </View>
        ))}
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { borderWidth: 2, borderColor: theme.textSecondary }]} />
          <ThemedText type="small" themeColor="textSecondary">
            Incomplete
          </ThemedText>
        </View>
      </View>
    </Card>
  );
}

function Row({ label, summary, children }: { label: string; summary: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowHeader}>
        <ThemedText type="smallBold">{label}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {summary}
        </ThemedText>
      </View>
      <View style={styles.cells}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.one,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cells: {
    flexDirection: 'row',
    gap: spacing.one,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 20,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: radius.full,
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
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
});
