import { useRouter } from 'expo-router';

import { todayIso } from '@/components/local-date';
import { HabitForm } from '@/components/habit-form';
import { Screen } from '@/components/screen';
import { ensureNotificationPermission } from '@/db/notification-device';
import { listHabitCategories } from '@/db/repositories/habit-category-repository';
import { createHabit } from '@/db/repositories/habit-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function NewHabitScreen() {
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({ categories: await listHabitCategories(db) }));

  if (!data) return null;

  return (
    <Screen>
      <HabitForm
        initial={null}
        categories={data.categories}
        onCreateCategory={() => router.push('/habit-categories')}
        onSubmit={async (values) => {
          await createHabit(ctx, values, todayIso());
          // The habit is saved either way; a refusal only means no reminder is shown.
          if (values.reminder) await ensureNotificationPermission();
          router.back();
        }}
      />
    </Screen>
  );
}
