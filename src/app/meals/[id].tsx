import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';

import { todayIso } from '@/components/local-date';
import { MealForm } from '@/components/meal-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { createMealFormServices } from '@/db/meal-day';
import { createFood } from '@/db/repositories/food-edit';
import { getFood, listFoods } from '@/db/repositories/food-repository';
import { deleteMeal, getMeal, recentFoodIds, saveMeal } from '@/db/repositories/meal-repository';
import { listMealTypes } from '@/db/repositories/meal-type-repository';
import { listSavedMeals } from '@/db/repositories/saved-meal-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function EditMealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ctx = useDbContext();
  const router = useRouter();
  const services = useMemo(() => createMealFormServices(ctx.db), [ctx.db]);
  const { data } = useScreenQuery(async ({ db }) => ({
    meal: await getMeal(db, id),
    mealTypes: await listMealTypes(db),
    foods: await listFoods(db),
    recentIds: await recentFoodIds(db),
    savedMeals: await listSavedMeals(db),
  }));

  if (!data) return null;

  const { meal } = data;
  if (!meal) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This meal no longer exists.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <MealForm
        initial={meal}
        mealTypes={data.mealTypes}
        foods={data.foods}
        recentIds={data.recentIds}
        savedMeals={data.savedMeals}
        services={services}
        onEditMealTypes={() => router.push('/meal-types')}
        today={todayIso()}
        onCreateFood={async (values) => (await getFood(ctx.db, await createFood(ctx, values)))!}
        onSubmit={async (values) => {
          await saveMeal(ctx, values, meal.id);
          router.back();
        }}
        onDelete={async () => {
          await deleteMeal(ctx, meal.id);
          router.back();
        }}
      />
    </Screen>
  );
}
