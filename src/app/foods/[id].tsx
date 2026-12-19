import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { askEditScope } from '@/components/edit-scope-dialog';
import { FoodForm } from '@/components/food-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { countAffectedMeals, updateFood } from '@/db/repositories/food-edit';
import { getFood, setArchived } from '@/db/repositories/food-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function EditFoodScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({ food: await getFood(db, id) }));

  if (!data) return null;

  const { food } = data;
  if (!food) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This food no longer exists.</ThemedText>
      </Screen>
    );
  }
  if (food.type === 'recipe') {
    return <Redirect href={{ pathname: '/recipes/[id]', params: { id: food.id } }} />;
  }

  return (
    <Screen>
      <FoodForm
        initial={food}
        onSubmit={async (values) => {
          const meals = await countAffectedMeals(ctx.db, food.id);
          const scope = meals > 0 ? await askEditScope(food.name, meals) : 'from-now-on';
          if (scope === null) return 'cancelled';
          await updateFood(ctx, food.id, values, scope);
          router.back();
          return 'saved';
        }}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Archived foods leave the lists and stay in the history.
      </ThemedText>
      <Button
        title={food.archived ? 'Restore food' : 'Archive food'}
        variant="secondary"
        onPress={async () => {
          await setArchived(ctx, food.id, !food.archived);
          router.back();
        }}
      />
    </Screen>
  );
}
