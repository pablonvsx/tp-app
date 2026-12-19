import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { StretchRoutineForm } from '@/components/stretch-routine-form';
import { ThemedText } from '@/components/themed-text';
import {
  getStretchRoutine,
  saveStretchRoutine,
  setStretchRoutineArchived,
} from '@/db/repositories/stretch-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function EditStretchRoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({ routine: await getStretchRoutine(db, id) }));

  if (!data) return null;

  const { routine } = data;
  if (!routine) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This routine no longer exists.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <StretchRoutineForm
        initial={routine}
        onSubmit={async (values) => {
          await saveStretchRoutine(ctx, values, routine.id);
          router.back();
        }}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Archived routines leave the list. Their history is kept.
      </ThemedText>
      <Button
        title={routine.archived ? 'Restore routine' : 'Archive routine'}
        variant="secondary"
        onPress={async () => {
          await setStretchRoutineArchived(ctx, routine.id, !routine.archived);
          router.back();
        }}
      />
    </Screen>
  );
}
