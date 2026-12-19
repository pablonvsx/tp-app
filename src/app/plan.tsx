import { useRouter } from 'expo-router';

import { PlanForm } from '@/components/plan-form';
import { todayIso } from '@/components/local-date';
import { Screen } from '@/components/screen';
import { listFoods } from '@/db/repositories/food-repository';
import { recentFoodIds } from '@/db/repositories/meal-repository';
import { isOtherMealType, listMealTypes } from '@/db/repositories/meal-type-repository';
import { getPlanInEffect, listPlanItems, savePlan } from '@/db/repositories/plan-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function PlanScreen() {
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => {
    const plan = await getPlanInEffect(db, todayIso());
    return {
      plan,
      items: plan ? await listPlanItems(db, plan.id) : [],
      mealTypes: await listMealTypes(db),
      foods: await listFoods(db),
      recentIds: await recentFoodIds(db),
    };
  });

  if (!data) return null;

  return (
    <Screen>
      <PlanForm
        plan={data.plan}
        initialItems={data.items}
        mealTypes={data.mealTypes.filter((type) => !isOtherMealType(type.id))}
        foods={data.foods}
        recentIds={data.recentIds}
        onEditMealTypes={() => router.push('/meal-types')}
        onSubmit={async (values, items) => {
          await savePlan(ctx, values, items, todayIso());
          router.back();
        }}
      />
    </Screen>
  );
}
