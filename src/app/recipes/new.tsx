import { useRouter } from 'expo-router';

import { RecipeForm } from '@/components/recipe-form';
import { Screen } from '@/components/screen';
import { createRecipe } from '@/db/repositories/food-edit';
import { listFoods } from '@/db/repositories/food-repository';
import { recentFoodIds } from '@/db/repositories/meal-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function NewRecipeScreen() {
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({
    foods: await listFoods(db),
    recentIds: await recentFoodIds(db),
  }));

  if (!data) return null;

  return (
    <Screen>
      <RecipeForm
        initial={null}
        foods={data.foods}
        recentIds={data.recentIds}
        onSubmit={async (values) => {
          await createRecipe(ctx, values);
          router.back();
          return 'saved';
        }}
      />
    </Screen>
  );
}
