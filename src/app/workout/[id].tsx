import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { WorkoutForm } from '@/components/workout-form';
import { getWorkout, saveWorkout, setWorkoutArchived } from '@/db/repositories/workout-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function EditWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({ workout: await getWorkout(db, id) }));

  if (!data) return null;

  const { workout } = data;
  if (!workout) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This workout no longer exists.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <WorkoutForm
        initial={workout}
        onSubmit={async (values) => {
          await saveWorkout(ctx, values, workout.id);
          router.back();
        }}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Archived workouts leave the list. Their history is kept.
      </ThemedText>
      <Button
        title={workout.archived ? 'Restore workout' : 'Archive workout'}
        variant="secondary"
        onPress={async () => {
          await setWorkoutArchived(ctx, workout.id, !workout.archived);
          router.back();
        }}
      />
    </Screen>
  );
}
