import { useLocalSearchParams, useRouter } from 'expo-router';

import { SavedMealForm } from '@/components/saved-meal-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { listFoods } from '@/db/repositories/food-repository';
import { recentFoodIds } from '@/db/repositories/meal-repository';
import {
  deleteSavedMeal,
  getSavedMeal,
  saveSavedMeal,
} from '@/db/repositories/saved-meal-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function EditSavedMealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({
    savedMeal: await getSavedMeal(db, id),
    foods: await listFoods(db),
    recentIds: await recentFoodIds(db),
  }));

  if (!data) return null;

  const { savedMeal } = data;
  if (!savedMeal) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This saved meal no longer exists.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <SavedMealForm
        initial={savedMeal}
        foods={data.foods}
        recentIds={data.recentIds}
        onSubmit={async (values) => {
          await saveSavedMeal(ctx, values, savedMeal.id);
          router.back();
        }}
        onDelete={async () => {
          await deleteSavedMeal(ctx, savedMeal.id);
          router.back();
        }}
      />
    </Screen>
  );
}
