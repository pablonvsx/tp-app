import { useLocalSearchParams, useRouter } from 'expo-router';

import { todayIso } from '@/components/local-date';
import { MeasurementForm } from '@/components/measurement-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import {
  deleteMeasurement,
  listMeasurements,
  saveMeasurement,
} from '@/db/repositories/measurement-repository';
import { getProfile } from '@/db/repositories/profile-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function EditMeasurementScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({
    profile: await getProfile(db),
    entries: await listMeasurements(db),
  }));

  if (!data) return null;

  const initial = data.entries.find((entry) => entry.id === id) ?? null;
  if (!initial) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This entry no longer exists.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <MeasurementForm
        initial={initial}
        entries={data.entries}
        profile={data.profile}
        today={todayIso()}
        onSubmit={async (values) => {
          await saveMeasurement(ctx, values, initial.id);
          router.back();
        }}
        onDelete={async () => {
          await deleteMeasurement(ctx, initial.id);
          router.back();
        }}
      />
    </Screen>
  );
}
