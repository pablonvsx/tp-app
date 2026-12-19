import { useState } from 'react';

import { Card } from '@/components/card';
import { MonthCalendar } from '@/components/month-calendar';
import { MonthNavigator } from '@/components/month-navigator';
import { CARDIO_MODE_OPTIONS, WORKOUT_TYPE_OPTIONS } from '@/components/options';
import { StatRow } from '@/components/stat-row';
import { ThemedText } from '@/components/themed-text';
import { workoutMarks } from '@/components/workout-marks';
import type { ProgressData } from '@/db/progress-data';
import { monthOf } from '@/domain/dates';
import { formatDuration, formatNumber } from '@/domain/format';
import { workoutSummary } from '@/domain/progress-activity';
import { periodRange, type Period } from '@/domain/progress-period';
import type { IsoDate, YearMonth } from '@/domain/types';

export function ProgressWorkoutsSection({
  data,
  today,
  period,
}: {
  data: ProgressData;
  today: IsoDate;
  period: Period;
}) {
  const [month, setMonth] = useState<YearMonth>(monthOf(today));
  const range = periodRange(period, today, data.firstDate);
  const logs = data.workoutLogs.filter((log) => log.date >= range.from && log.date <= range.to);
  const summary = workoutSummary(logs, data.workouts);
  const marks = workoutMarks(data.workoutLogs, data.workouts);

  return (
    <>
      {summary.count === 0 ? (
        <ThemedText themeColor="textSecondary">No workouts logged in this period.</ThemedText>
      ) : (
        <>
          <Card title="Total">
            <StatRow label="Workouts" value={String(summary.count)} />
            <StatRow label="Time" value={formatDuration(summary.minutes)} />
            <StatRow label="Distance" value={`${formatNumber(summary.distanceKm)} km`} />
          </Card>

          <Card title="By type">
            {summary.byType.map((entry) => (
              <StatRow
                key={entry.type}
                label={WORKOUT_TYPE_OPTIONS.find((option) => option.value === entry.type)!.label}
                value={`${entry.count} · ${formatDuration(entry.minutes)}`}
              />
            ))}
          </Card>

          {summary.cardio.length > 0 ? (
            <Card title="Cardio">
              {summary.cardio.map((entry) => (
                <StatRow
                  key={entry.mode}
                  label={CARDIO_MODE_OPTIONS.find((option) => option.value === entry.mode)!.label}
                  value={`${formatNumber(entry.distanceKm)} km`}
                  detail={entry.rate ? `average ${entry.rate}` : undefined}
                />
              ))}
            </Card>
          ) : null}
        </>
      )}

      <MonthNavigator month={month} lastMonth={monthOf(today)} onChange={setMonth} />
      <Card>
        <MonthCalendar month={month} marks={marks} today={today} />
      </Card>
    </>
  );
}
