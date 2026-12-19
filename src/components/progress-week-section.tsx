import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { StatRow } from '@/components/stat-row';
import { ThemedText } from '@/components/themed-text';
import type { ProgressData } from '@/db/progress-data';
import { describeBalance, classifyBalance } from '@/domain/balance';
import { addDays, formatShortDate } from '@/domain/dates';
import { formatDuration, formatKcal, formatMl, formatNumber, formatSigned } from '@/domain/format';
import { formatPercent } from '@/domain/habit-stats';
import { waterRecords, waterSummary, workoutSummary } from '@/domain/progress-activity';
import { bodySeries, changeOver } from '@/domain/progress-body';
import { dietRecords, dietSummary } from '@/domain/progress-diet';
import { habitsSummary } from '@/domain/progress-habits';
import { datesIn, weekOf } from '@/domain/progress-period';
import { stretchedDays } from '@/domain/stretching-summary';
import type { IsoDate } from '@/domain/types';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** One week, Sunday to Saturday, with the main figure of each area. */
export function ProgressWeekSection({ data, today }: { data: ProgressData; today: IsoDate }) {
  const theme = useTheme();
  const [shown, setShown] = useState<IsoDate>(today);
  const week = weekOf(shown);
  const atCurrent = week.to >= today;
  // Days that have not happened yet do not count.
  const dates = datesIn({ from: week.from, to: atCurrent ? today : week.to });
  const inWeek = new Set(dates);

  const diet = dietSummary(
    dietRecords({ ...data, dates }),
    data.meals,
    data.marginKcal,
  );
  const water = waterSummary(waterRecords(dates, data.water, data.plans));
  const workouts = workoutSummary(
    data.workoutLogs.filter((log) => inWeek.has(log.date)),
    data.workouts,
  );
  const stretching = stretchedDays(data.stretchLogs.filter((log) => inWeek.has(log.date)));
  const habits = habitsSummary({ ...data, dates, today });
  const weight = changeOver(
    bodySeries(data.body.measurements, 'weight', data.body.profile),
    week.from,
    week.to,
  );
  const waist = changeOver(
    bodySeries(data.body.measurements, 'waist', data.body.profile),
    week.from,
    week.to,
  );

  const arrow = (direction: 'left' | 'right', disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={direction === 'left' ? 'Previous week' : 'Next week'}
      disabled={disabled}
      onPress={() => setShown(addDays(week.from, direction === 'left' ? -7 : 7))}
      hitSlop={spacing.two}
    >
      <SymbolView
        name={{ android: direction === 'left' ? 'chevron_left' : 'chevron_right' }}
        size={28}
        tintColor={disabled ? theme.border : theme.text}
      />
    </Pressable>
  );

  return (
    <>
      <View style={styles.navigator}>
        {arrow('left', false)}
        <ThemedText type="subtitle">
          {formatShortDate(week.from)} to {formatShortDate(week.to)}
        </ThemedText>
        {arrow('right', atCurrent)}
      </View>

      <Card title="Diet">
        <StatRow
          label="Average intake"
          value={diet.average ? `${formatKcal(diet.average.kcal)} kcal` : null}
          detail="complete days"
        />
        <StatRow
          label="Average balance"
          value={
            diet.averageBalanceKcal === null
              ? null
              : describeBalance({
                  kcal: diet.averageBalanceKcal,
                  kind: classifyBalance(diet.averageBalanceKcal, data.marginKcal),
                })
          }
        />
        <StatRow label="Complete days" value={`${diet.completeDays} of ${diet.days}`} />
        <StatRow
          label="Meals by quality"
          value={`${diet.quality.good} good · ${diet.quality.attention} attention · ${diet.quality.bad} bad`}
        />
      </Card>

      <Card title="Workouts">
        <StatRow label="Workouts" value={String(workouts.count)} />
        <StatRow label="Time" value={formatDuration(workouts.minutes)} />
        <StatRow label="Distance" value={`${formatNumber(workouts.distanceKm)} km`} />
      </Card>

      <Card title="Stretching">
        <StatRow label="Days stretched" value={`${stretching} of ${dates.length}`} />
      </Card>

      <Card title="Habits">
        <StatRow label="Completed" value={formatPercent(habits.rate)} />
        <StatRow label="Done" value={String(habits.done)} />
        <StatRow label="Not done" value={String(habits.notDone)} />
      </Card>

      <Card title="Water">
        <StatRow
          label="Average per day"
          value={water.averageMl === null ? null : `${formatMl(water.averageMl)} ml`}
          detail={`${water.loggedDays} days logged`}
        />
        <StatRow
          label="Days on target"
          value={water.daysWithTarget === 0 ? null : `${water.targetDays} of ${water.daysWithTarget}`}
        />
      </Card>

      <Card title="Body">
        <StatRow label="Weight change" value={weight === null ? null : `${formatSigned(weight)} kg`} />
        <StatRow label="Waist change" value={waist === null ? null : `${formatSigned(waist)} cm`} />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  navigator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
