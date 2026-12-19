import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { HabitForm } from '@/components/habit-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ensureNotificationPermission } from '@/db/notification-device';
import { listHabitCategories } from '@/db/repositories/habit-category-repository';
import { getHabit, setHabitArchived, updateHabit } from '@/db/repositories/habit-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function EditHabitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({
    habit: await getHabit(db, id),
    categories: await listHabitCategories(db),
  }));

  if (!data) return null;

  const { habit } = data;
  if (!habit) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This habit no longer exists.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <HabitForm
        initial={habit}
        categories={data.categories}
        onCreateCategory={() => router.push('/habit-categories')}
        onSubmit={async (values) => {
          await updateHabit(ctx, habit.id, values);
          // The habit is saved either way; a refusal only means no reminder is shown.
          if (values.reminder) await ensureNotificationPermission();
          router.back();
        }}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Archived habits leave the lists. Their history is kept.
      </ThemedText>
      <Button
        title={habit.archived ? 'Restore habit' : 'Archive habit'}
        variant="secondary"
        onPress={async () => {
          await setHabitArchived(ctx, habit.id, !habit.archived);
          // Back to the habit list, not to the detail of a habit that just left it.
          router.dismissTo('/habits');
        }}
      />
    </Screen>
  );
}
