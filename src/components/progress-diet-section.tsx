import { balanceColor, BALANCE_OPTIONS } from '@/components/balance-colors';
import { BarChart, type Bar } from '@/components/bar-chart';
import { Card } from '@/components/card';
import { ChartLegend } from '@/components/chart-legend';
import { StatRow } from '@/components/stat-row';
import { ThemedText } from '@/components/themed-text';
import type { ProgressData } from '@/db/progress-data';
import { classifyBalance, describeBalance } from '@/domain/balance';
import { averageValues } from '@/domain/chart-scale';
import { formatShortDate } from '@/domain/dates';
import { formatKcal, formatNumber } from '@/domain/format';
import { dietRecords, dietSummary, type Macros } from '@/domain/progress-diet';
import { datesIn, periodRange, type Period } from '@/domain/progress-period';
import type { IsoDate } from '@/domain/types';

const MAX_BARS = 90;

const MACROS: readonly { key: keyof Macros; label: string; unit: string }[] = [
  { key: 'kcal', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbohydrate', label: 'Carbs', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
];

export function ProgressDietSection({
  data,
  today,
  period,
}: {
  data: ProgressData;
  today: IsoDate;
  period: Period;
}) {
  const range = periodRange(period, today, data.firstDate);
  const records = dietRecords({ ...data, dates: datesIn(range) });
  const summary = dietSummary(records, data.meals, data.marginKcal);
  const grouped = records.length > MAX_BARS;

  const calories = records.map((record) => record.eaten?.kcal ?? null);
  const calorieBars: Bar[] = averageValues(calories, MAX_BARS).map((value, index) => ({
    value,
    // A lighter bar is a day not marked as complete. Long periods average several days.
    color: grouped || records[index].completed ? 'primary' : 'primarySoft',
  }));

  const balances = records.map((record) => (record.completed ? record.balanceKcal : null));
  const balanceBars: Bar[] = averageValues(balances, MAX_BARS).map((value) => ({
    value,
    color: value === null ? 'border' : balanceColor(classifyBalance(value, data.marginKcal)),
  }));

  const target = records[records.length - 1]?.plan?.kcal ?? null;
  const labels = { startLabel: formatShortDate(range.from), endLabel: formatShortDate(range.to) };
  const amount = (value: number, key: keyof Macros) =>
    key === 'kcal' ? formatKcal(value) : formatNumber(value, 0);

  if (calories.every((value) => value === null)) {
    return <ThemedText themeColor="textSecondary">No meals logged in this period.</ThemedText>;
  }

  return (
    <>
      <Card title="Calories per day">
        <BarChart
          bars={calorieBars}
          target={target}
          formatY={(value) => formatKcal(value)}
          accessibilityLabel="Calories eaten per day"
          {...labels}
        />
        <ChartLegend
          items={[
            { label: 'Complete day', color: 'primary' },
            ...(grouped ? [] : [{ label: 'Incomplete', color: 'primarySoft' as const }]),
            ...(target === null ? [] : [{ label: 'Plan target (dashed)', color: 'text' as const, outline: true }]),
          ]}
        />
      </Card>

      <Card title="Balance per day">
        {balances.every((value) => value === null) ? (
          <ThemedText themeColor="textSecondary">
            The balance needs complete days, a profile and a weight.
          </ThemedText>
        ) : (
          <>
            <BarChart
              bars={balanceBars}
              formatY={(value) => formatKcal(value)}
              accessibilityLabel="Calorie balance per complete day"
              {...labels}
            />
            <ChartLegend items={BALANCE_OPTIONS.map((option) => ({ label: option.label, color: option.color }))} />
          </>
        )}
        <StatRow
          label="Average balance"
          value={
            summary.averageBalanceKcal === null
              ? null
              : describeBalance({
                  kcal: summary.averageBalanceKcal,
                  kind: classifyBalance(summary.averageBalanceKcal, data.marginKcal),
                })
          }
        />
      </Card>

      <Card title="Average of complete days">
        {summary.average ? (
          MACROS.map(({ key, label, unit }) => (
            <StatRow
              key={key}
              label={label}
              value={
                summary.averageTarget
                  ? `${amount(summary.average![key], key)} of ${amount(summary.averageTarget[key], key)} ${unit}`
                  : `${amount(summary.average![key], key)} ${unit}`
              }
            />
          ))
        ) : (
          <ThemedText themeColor="textSecondary">Mark days as complete to see averages.</ThemedText>
        )}
        <StatRow
          label="Days on target"
          value={summary.daysWithTarget === 0 ? null : `${summary.onTargetDays} of ${summary.daysWithTarget}`}
        />
        <StatRow label="Complete days" value={`${summary.completeDays} of ${summary.days}`} />
      </Card>
    </>
  );
}
