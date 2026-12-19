import { useRouter } from 'expo-router';

import { todayIso } from '@/components/local-date';
import { MeasurementForm } from '@/components/measurement-form';
import { Screen } from '@/components/screen';
import { listMeasurements, saveMeasurement } from '@/db/repositories/measurement-repository';
import { getProfile } from '@/db/repositories/profile-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function NewMeasurementScreen() {
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({
    profile: await getProfile(db),
    entries: await listMeasurements(db),
  }));

  if (!data) return null;

  return (
    <Screen>
      <MeasurementForm
        initial={null}
        entries={data.entries}
        profile={data.profile}
        today={todayIso()}
        onSubmit={async (values) => {
          await saveMeasurement(ctx, values);
          router.back();
        }}
      />
    </Screen>
  );
}
