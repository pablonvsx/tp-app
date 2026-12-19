import { useRouter } from 'expo-router';

import { Screen } from '@/components/screen';
import { WorkoutForm } from '@/components/workout-form';
import { saveWorkout } from '@/db/repositories/workout-repository';
import { useDbContext } from '@/db/use-db-context';

export default function NewWorkoutScreen() {
  const ctx = useDbContext();
  const router = useRouter();

  return (
    <Screen>
      <WorkoutForm
        initial={null}
        onSubmit={async (values) => {
          await saveWorkout(ctx, values);
          router.back();
        }}
      />
    </Screen>
  );
}
