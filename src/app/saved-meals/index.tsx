import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { NutritionSummary } from '@/components/nutrition-summary';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { listFoods } from '@/db/repositories/food-repository';
import { listSavedMeals } from '@/db/repositories/saved-meal-repository';
import { useScreenQuery } from '@/db/use-db-context';
import { planItemsNutrition } from '@/domain/plan';

export default function SavedMealsScreen() {
  const router = useRouter();
  const { data, error } = useScreenQuery(async ({ db }) => ({
    savedMeals: await listSavedMeals(db),
    foods: await listFoods(db),
  }));

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load saved meals: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const foodsById = new Map(data.foods.map((food) => [food.id, food]));

  return (
    <Screen>
      <Button title="New saved meal" onPress={() => router.push('/saved-meals/new')} />
      <ThemedText type="small" themeColor="textSecondary">
        A saved meal is a set of foods you eat together. Add one to a meal in a single tap.
      </ThemedText>

      {data.savedMeals.length === 0 ? (
        <ThemedText themeColor="textSecondary">No saved meals yet.</ThemedText>
      ) : (
        data.savedMeals.map((meal) => (
          <Pressable
            key={meal.id}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${meal.name}`}
            onPress={() => router.push({ pathname: '/saved-meals/[id]', params: { id: meal.id } })}
          >
            <Card>
              <ThemedText>{meal.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {meal.items.length} {meal.items.length === 1 ? 'item' : 'items'}
              </ThemedText>
              <NutritionSummary nutrition={planItemsNutrition(meal.items, foodsById)} />
            </Card>
          </Pressable>
        ))
      )}
    </Screen>
  );
}
