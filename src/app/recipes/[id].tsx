import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { askEditScope } from '@/components/edit-scope-dialog';
import { RecipeForm } from '@/components/recipe-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { countAffectedMeals, updateRecipe } from '@/db/repositories/food-edit';
import { getFood, listFoods, listRecipeIngredients, setArchived } from '@/db/repositories/food-repository';
import { recentFoodIds } from '@/db/repositories/meal-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';

export default function EditRecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ctx = useDbContext();
  const router = useRouter();
  const { data } = useScreenQuery(async ({ db }) => ({
    recipe: await getFood(db, id),
    ingredients: await listRecipeIngredients(db, id),
    foods: await listFoods(db),
    recentIds: await recentFoodIds(db),
  }));

  if (!data) return null;

  const { recipe } = data;
  if (!recipe || recipe.type !== 'recipe') {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">This recipe no longer exists.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <RecipeForm
        initial={{ recipe, ingredients: data.ingredients }}
        foods={data.foods}
        recentIds={data.recentIds}
        onSubmit={async (values) => {
          const meals = await countAffectedMeals(ctx.db, recipe.id);
          const scope = meals > 0 ? await askEditScope(recipe.name, meals) : 'from-now-on';
          if (scope === null) return 'cancelled';
          await updateRecipe(ctx, recipe.id, values, scope);
          router.back();
          return 'saved';
        }}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Archived recipes leave the lists and stay in the history.
      </ThemedText>
      <Button
        title={recipe.archived ? 'Restore recipe' : 'Archive recipe'}
        variant="secondary"
        onPress={async () => {
          await setArchived(ctx, recipe.id, !recipe.archived);
          router.back();
        }}
      />
    </Screen>
  );
}
