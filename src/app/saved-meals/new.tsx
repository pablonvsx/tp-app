import { useRouter } from 'expo-router';

import { SavedMealForm } from '@/components/saved-meal-form';
import { Screen } from '@/components/screen';
import { listFoods } from '@/db/repositories/food-repository';
import { recentFoodIds } from '@/db/repositories/meal-repository';
import { saveSavedMeal } from '@/db/repositories/saved-meal-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function NewSavedMealScreen() {
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({
    foods: await listFoods(db),
    recentIds: await recentFoodIds(db),
  }));

  if (!data) return null;

  return (
    <Screen>
      <SavedMealForm
        initial={null}
        foods={data.foods}
        recentIds={data.recentIds}
        onSubmit={async (values) => {
          await saveSavedMeal(ctx, values);
          router.back();
        }}
      />
    </Screen>
  );
}
