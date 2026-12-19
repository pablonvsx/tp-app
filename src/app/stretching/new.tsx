import { useRouter } from 'expo-router';

import { Screen } from '@/components/screen';
import { StretchRoutineForm } from '@/components/stretch-routine-form';
import { saveStretchRoutine } from '@/db/repositories/stretch-repository';
import { useDbContext } from '@/db/use-db-context';

export default function NewStretchRoutineScreen() {
  const ctx = useDbContext();
  const router = useRouter();

  return (
    <Screen>
      <StretchRoutineForm
        initial={null}
        onSubmit={async (values) => {
          await saveStretchRoutine(ctx, values);
          router.back();
        }}
      />
    </Screen>
  );
}
