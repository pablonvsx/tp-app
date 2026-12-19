import { useState } from 'react';

import { Card } from '@/components/card';
import { MonthCalendar } from '@/components/month-calendar';
import { MonthNavigator } from '@/components/month-navigator';
import { StatRow } from '@/components/stat-row';
import { ThemedText } from '@/components/themed-text';
import { dayCountMarks } from '@/components/workout-marks';
import type { ProgressData } from '@/db/progress-data';
import { monthOf } from '@/domain/dates';
import { periodRange, type Period } from '@/domain/progress-period';
import { stretchCountLabel, stretchedDays } from '@/domain/stretching-summary';
import type { IsoDate, YearMonth } from '@/domain/types';

export function ProgressStretchingSection({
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
  const days = stretchedDays(
    data.stretchLogs.filter((log) => log.date >= range.from && log.date <= range.to),
  );

  return (
    <>
      {days === 0 ? (
        <ThemedText themeColor="textSecondary">No stretching logged in this period.</ThemedText>
      ) : (
        <Card title="Total">
          <StatRow label="Days stretched" value={String(days)} />
        </Card>
      )}

      <MonthNavigator month={month} lastMonth={monthOf(today)} onChange={setMonth} />
      <Card>
        <MonthCalendar
          month={month}
          marks={dayCountMarks(data.stretchLogs, stretchCountLabel)}
          today={today}
        />
      </Card>
    </>
  );
}
