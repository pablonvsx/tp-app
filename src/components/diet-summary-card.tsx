import { StyleSheet, View } from 'react-native';

import { balanceColor } from '@/components/balance-colors';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { NutritionSummary } from '@/components/nutrition-summary';
import { ProgressBar } from '@/components/progress-bar';
import { ThemedText } from '@/components/themed-text';
import { describeBalance, type DayBalance } from '@/domain/balance';
import { formatKcal, formatNumber } from '@/domain/format';
import { remainingForDay } from '@/domain/plan';
import type { Nutrition, Plan } from '@/domain/types';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface DietSummaryCardProps {
  plan: Plan | null;
  eaten: Nutrition;
  balance: DayBalance | null;
  completed: boolean;
  onSetUpPlan: () => void;
}

/** What is left of the day's plan, and the balance against the estimated expenditure. */
export function DietSummaryCard({ plan, eaten, balance, completed, onSetUpPlan }: DietSummaryCardProps) {
  const theme = useTheme();
  const left = plan ? remainingForDay(plan, eaten) : null;
  const macro = (value: number) => `${formatNumber(Math.abs(value), 0)} g${value < 0 ? ' over' : ''}`;

  return (
    <Card title="Diet">
      {plan && left ? (
        <>
          <View style={styles.summary}>
            <ThemedText type="subtitle">
              {left.kcal >= 0 ? `${formatKcal(left.kcal)} kcal left` : `${formatKcal(-left.kcal)} kcal over`}
            </ThemedText>
            <ThemedText themeColor="textSecondary">
              {formatKcal(eaten.kcal)} of {formatKcal(plan.kcal)}
            </ThemedText>
          </View>
          <ProgressBar fraction={eaten.kcal / plan.kcal} />
          <ThemedText type="small" themeColor="textSecondary">
            Protein {macro(left.protein)} · Carbs {macro(left.carbohydrate)} · Fat {macro(left.fat)}
          </ThemedText>
        </>
      ) : (
        <>
          <ThemedText type="subtitle">{formatKcal(eaten.kcal)} kcal</ThemedText>
          <NutritionSummary nutrition={eaten} />
          <Button title="Set up your plan" variant="secondary" onPress={onSetUpPlan} />
        </>
      )}

      {balance ? (
        <View style={styles.balance}>
          <View style={[styles.dot, { backgroundColor: theme[balanceColor(balance.kind)] }]} />
          <ThemedText type="small">
            {completed ? 'Balance' : 'Partial balance'}: {describeBalance(balance)}
          </ThemedText>
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Set up your profile and log a weight to see the calorie balance.
        </ThemedText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.two,
  },
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
});
