import { useRouter } from 'expo-router';

import { BodyChartCard } from '@/components/body-chart-card';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { StatRow } from '@/components/stat-row';
import type { ProgressData } from '@/db/progress-data';
import { bmi } from '@/domain/bmi';
import { formatEntryDate } from '@/domain/dates';
import { formatNumber } from '@/domain/format';
import { latestBodyFat, latestWeight } from '@/domain/measurements';
import { dietRecords } from '@/domain/progress-diet';
import { datesIn, periodRange } from '@/domain/progress-period';
import type { IsoDate } from '@/domain/types';

export function ProgressBodySection({ data, today }: { data: ProgressData; today: IsoDate }) {
  const router = useRouter();
  const { measurements, profile } = data.body;
  const weight = latestWeight(measurements);
  const bodyFat = profile ? latestBodyFat(measurements, profile) : null;
  const bodyMassIndex = weight && profile ? bmi(weight.weight, profile.heightCm) : null;
  // The balance of every complete day, for the chart to lay over the period it shows.
  const balances = dietRecords({
    ...data,
    dates: datesIn(periodRange('all', today, data.firstDate)),
  }).flatMap((record) =>
    record.completed && record.balanceKcal !== null
      ? [{ date: record.date, kcal: record.balanceKcal }]
      : [],
  );

  return (
    <>
      <BodyChartCard
        measurements={measurements}
        profile={profile}
        today={today}
        balance={{ entries: balances, marginKcal: data.marginKcal }}
      />

      <Card title="Latest">
        <StatRow
          label="Weight"
          value={weight ? `${formatNumber(weight.weight)} kg` : null}
          detail={weight ? formatEntryDate(weight.date, today) : undefined}
        />
        <StatRow label="BMI" value={bodyMassIndex === null ? null : formatNumber(bodyMassIndex)} />
        <StatRow
          label="Body fat"
          value={bodyFat ? `${formatNumber(bodyFat.value)}%` : null}
          detail={
            bodyFat
              ? `${bodyFat.origin === 'calculated' ? 'estimated' : 'reported'} · ${formatEntryDate(bodyFat.date, today)}`
              : undefined
          }
        />
        {measurements.length >= 2 ? (
          <Button
            title="Compare two entries"
            variant="secondary"
            onPress={() => router.push('/measurements/compare')}
          />
        ) : null}
      </Card>
    </>
  );
}
