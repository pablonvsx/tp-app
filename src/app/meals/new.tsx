import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';

import { todayIso } from '@/components/local-date';
import { MealForm } from '@/components/meal-form';
import { Screen } from '@/components/screen';
import { createMealFormServices } from '@/db/meal-day';
import { createFood } from '@/db/repositories/food-edit';
import { getFood, listFoods } from '@/db/repositories/food-repository';
import { recentFoodIds, saveMeal } from '@/db/repositories/meal-repository';
import { listMealTypes } from '@/db/repositories/meal-type-repository';
import { listSavedMeals } from '@/db/repositories/saved-meal-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { isValidIsoDate } from '@/domain/dates';

/** Param (optional): `date` of the day being viewed. The meal type is chosen on the form. */
export default function NewMealScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const ctx = useDbContext();
  const router = useRouter();
  const services = useMemo(() => createMealFormServices(ctx.db), [ctx.db]);
  const date = params.date && isValidIsoDate(params.date) ? params.date : todayIso();

  const { data } = useScreenQuery(async ({ db }) => ({
    mealTypes: await listMealTypes(db),
    foods: await listFoods(db),
    recentIds: await recentFoodIds(db),
    savedMeals: await listSavedMeals(db),
  }));

  if (!data) return null;

  return (
    <Screen>
      <MealForm
        initial={null}
        defaults={{ date }}
        mealTypes={data.mealTypes}
        foods={data.foods}
        recentIds={data.recentIds}
        savedMeals={data.savedMeals}
        services={services}
        onEditMealTypes={() => router.push('/meal-types')}
        today={todayIso()}
        onCreateFood={async (values) => (await getFood(ctx.db, await createFood(ctx, values)))!}
        onSubmit={async (values) => {
          await saveMeal(ctx, values);
          router.back();
        }}
      />
    </Screen>
  );
}
