import { useState } from 'react';

import { ChipGroup } from '@/components/chip';
import { todayIso } from '@/components/local-date';
import { PeriodChips } from '@/components/period-chips';
import { ProgressBodySection } from '@/components/progress-body-section';
import { ProgressDietSection } from '@/components/progress-diet-section';
import { ProgressHabitsSection } from '@/components/progress-habits-section';
import { ProgressStretchingSection } from '@/components/progress-stretching-section';
import { ProgressWaterSection } from '@/components/progress-water-section';
import { ProgressWeekSection } from '@/components/progress-week-section';
import { ProgressWorkoutsSection } from '@/components/progress-workouts-section';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { loadProgress } from '@/db/progress-data';
import { useScreenQuery } from '@/db/use-db-context';
import type { Period } from '@/domain/progress-period';

type Section = 'week' | 'diet' | 'water' | 'workouts' | 'stretching' | 'habits' | 'body';

const SECTIONS: readonly { value: Section; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'diet', label: 'Diet' },
  { value: 'water', label: 'Water' },
  { value: 'workouts', label: 'Workouts' },
  { value: 'stretching', label: 'Stretching' },
  { value: 'habits', label: 'Habits' },
  { value: 'body', label: 'Body' },
];

const PERIODS: readonly Period[] = ['7', '30', '90', 'all'];

export default function ProgressScreen() {
  const today = todayIso();
  const [section, setSection] = useState<Section>('week');
  const [period, setPeriod] = useState<Period>('7');
  const { data, error } = useScreenQuery(async ({ db }) => loadProgress(db, today));

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load progress: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  // Week and body choose their own periods.
  const hasPeriod = section !== 'week' && section !== 'body';

  return (
    <Screen>
      <ChipGroup options={SECTIONS} value={section} onChange={setSection} />
      {hasPeriod ? <PeriodChips periods={PERIODS} value={period} onChange={setPeriod} /> : null}

      {section === 'week' ? <ProgressWeekSection data={data} today={today} /> : null}
      {section === 'diet' ? <ProgressDietSection data={data} today={today} period={period} /> : null}
      {section === 'water' ? <ProgressWaterSection data={data} today={today} period={period} /> : null}
      {section === 'workouts' ? (
        <ProgressWorkoutsSection data={data} today={today} period={period} />
      ) : null}
      {section === 'stretching' ? (
        <ProgressStretchingSection data={data} today={today} period={period} />
      ) : null}
      {section === 'habits' ? <ProgressHabitsSection data={data} today={today} period={period} /> : null}
      {section === 'body' ? <ProgressBodySection data={data} today={today} /> : null}
    </Screen>
  );
}
