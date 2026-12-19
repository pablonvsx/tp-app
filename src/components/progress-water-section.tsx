import { BarChart } from '@/components/bar-chart';
import { Card } from '@/components/card';
import { ChartLegend } from '@/components/chart-legend';
import { StatRow } from '@/components/stat-row';
import { ThemedText } from '@/components/themed-text';
import type { ProgressData } from '@/db/progress-data';
import { averageValues } from '@/domain/chart-scale';
import { formatShortDate } from '@/domain/dates';
import { formatMl } from '@/domain/format';
import { waterRecords, waterSummary } from '@/domain/progress-activity';
import { datesIn, periodRange, type Period } from '@/domain/progress-period';
import type { IsoDate } from '@/domain/types';

export function ProgressWaterSection({
  data,
  today,
  period,
}: {
  data: ProgressData;
  today: IsoDate;
  period: Period;
}) {
  const range = periodRange(period, today, data.firstDate);
  const records = waterRecords(datesIn(range), data.water, data.plans);
  const summary = waterSummary(records);
  const target = records[records.length - 1]?.targetMl ?? null;

  if (summary.loggedDays === 0) {
    return <ThemedText themeColor="textSecondary">No water logged in this period.</ThemedText>;
  }

  return (
    <>
      <Card title="Water per day">
        <BarChart
          bars={averageValues(
            records.map((record) => record.ml),
            90,
          ).map((value) => ({ value, color: 'primary' }))}
          target={target}
          formatY={(value) => `${formatMl(value)} ml`}
          startLabel={formatShortDate(range.from)}
          endLabel={formatShortDate(range.to)}
          accessibilityLabel="Water per day"
        />
        {target === null ? null : (
          <ChartLegend items={[{ label: 'Plan target (dashed)', color: 'text', outline: true }]} />
        )}
      </Card>

      <Card>
        <StatRow
          label="Average per day"
          value={summary.averageMl === null ? null : `${formatMl(summary.averageMl)} ml`}
          detail={`${summary.loggedDays} days logged`}
        />
        <StatRow
          label="Days on target"
          value={summary.daysWithTarget === 0 ? null : `${summary.targetDays} of ${summary.daysWithTarget}`}
        />
      </Card>
    </>
  );
}
