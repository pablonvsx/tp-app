import { useState } from 'react';

import { Card } from '@/components/card';
import { Chip, ChipGroup } from '@/components/chip';
import { balanceColor, BALANCE_OPTIONS } from '@/components/balance-colors';
import { ChartLegend } from '@/components/chart-legend';
import { LineChart, type LineSeries } from '@/components/line-chart';
import { PeriodChips } from '@/components/period-chips';
import { ThemedText } from '@/components/themed-text';
import { classifyBalance } from '@/domain/balance';
import { daysBetween, formatShortDate } from '@/domain/dates';
import { formatNumber, formatSigned } from '@/domain/format';
import { movingAverage } from '@/domain/moving-average';
import { bodySeries, changeOver, type BodyMetric } from '@/domain/progress-body';
import { periodRange, type Period } from '@/domain/progress-period';
import type { IsoDate, Measurement, Profile } from '@/domain/types';

const METRICS: readonly { value: BodyMetric; label: string; unit: string }[] = [
  { value: 'weight', label: 'Weight', unit: 'kg' },
  { value: 'waist', label: 'Waist', unit: 'cm' },
  { value: 'abdomen', label: 'Abdomen', unit: 'cm' },
  { value: 'bodyFat', label: 'Body fat', unit: '%' },
];

export const BODY_PERIODS: readonly Period[] = ['30', '90', 'all'];

interface BodyChartCardProps {
  measurements: readonly Measurement[];
  profile: Pick<Profile, 'sex' | 'heightCm'> | null;
  today: IsoDate;
  /** Balance of each complete day, to lay it over the chart. Without it the option is hidden. */
  balance?: { entries: readonly { date: IsoDate; kcal: number }[]; marginKcal: number };
}

/** A measurement over time, with the 7-day average for weight. */
export function BodyChartCard({ measurements, profile, today, balance }: BodyChartCardProps) {
  const [metric, setMetric] = useState<BodyMetric>('weight');
  const [period, setPeriod] = useState<Period>('30');
  const [showBalance, setShowBalance] = useState(false);

  const series = bodySeries(measurements, metric, profile);
  const range = periodRange(period, today, series[0]?.date ?? null);
  const inRange = (date: IsoDate) => date >= range.from && date <= range.to;
  const x = (date: IsoDate) => daysBetween(range.from, date);
  const values = series.filter((entry) => inRange(entry.date));
  // The average is taken over the whole history first, so the first days use earlier entries.
  const average = metric === 'weight' ? movingAverage(series).filter((entry) => inRange(entry.date)) : [];
  const change = changeOver(series, range.from, range.to);
  const { label, unit } = METRICS.find((option) => option.value === metric)!;

  const lines: LineSeries[] = [
    { points: values.map((entry) => ({ x: x(entry.date), y: entry.value })), color: 'primary', dots: true },
    ...(average.length > 0
      ? [{ points: average.map((entry) => ({ x: x(entry.date), y: entry.value })), color: 'primarySoft' as const }]
      : []),
  ];
  const bars =
    balance && showBalance
      ? balance.entries
          .filter((entry) => inRange(entry.date))
          .map((entry) => ({
            x: x(entry.date),
            y: entry.kcal,
            color: balanceColor(classifyBalance(entry.kcal, balance.marginKcal)),
          }))
      : [];

  return (
    <Card title="Trend">
      <ChipGroup options={METRICS} value={metric} onChange={setMetric} />
      <PeriodChips periods={BODY_PERIODS} value={period} onChange={setPeriod} />
      {values.length === 0 ? (
        <ThemedText themeColor="textSecondary">No {label.toLowerCase()} entries in this period.</ThemedText>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Latest {formatNumber(values[values.length - 1].value)} {unit}
            {change === null ? '' : ` · ${formatSigned(change)} ${unit} in the period`}
          </ThemedText>
          <LineChart
            series={lines}
            bars={bars}
            xMax={Math.max(1, x(range.to))}
            formatY={(value) => `${formatNumber(value)} ${unit}`}
            startLabel={formatShortDate(range.from)}
            endLabel={formatShortDate(range.to)}
            accessibilityLabel={`${label} from ${formatShortDate(range.from)} to ${formatShortDate(range.to)}`}
          />
          <ChartLegend
            items={[
              { label, color: 'primary' },
              ...(average.length > 0 ? [{ label: '7-day average', color: 'primarySoft' as const }] : []),
              ...(bars.length > 0 ? BALANCE_OPTIONS.map((option) => ({ label: option.label, color: option.color })) : []),
            ]}
          />
        </>
      )}
      {balance ? (
        <Chip
          label="Show calorie balance"
          selected={showBalance}
          onPress={() => setShowBalance((value) => !value)}
        />
      ) : null}
    </Card>
  );
}
