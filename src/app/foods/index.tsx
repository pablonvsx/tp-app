import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChipGroup } from '@/components/chip';
import { NutritionSummary } from '@/components/nutrition-summary';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { listFoods, setFavorite } from '@/db/repositories/food-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { searchFoods } from '@/domain/food-search';
import type { Food } from '@/domain/types';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

type ListFilter = 'all' | 'favorites' | 'recipes' | 'archived';

const FILTERS: readonly { value: ListFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'favorites', label: 'Favorites' },
  { value: 'recipes', label: 'Recipes' },
  { value: 'archived', label: 'Archived' },
];

export default function FoodsScreen() {
  const router = useRouter();
  const ctx = useDbContext();
  const theme = useTheme();
  const { data, error, reload } = useScreenQuery(async ({ db }) => listFoods(db));
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ListFilter>('all');

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load foods: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const visible =
    filter === 'archived'
      ? searchFoods(
          data.filter((food) => food.archived),
          { query, includeArchived: true },
        )
      : searchFoods(data, { query, filter });

  const open = (food: Food) =>
    router.push(
      food.type === 'recipe'
        ? { pathname: '/recipes/[id]', params: { id: food.id } }
        : { pathname: '/foods/[id]', params: { id: food.id } },
    );

  const toggleFavorite = async (food: Food) => {
    await setFavorite(ctx, food.id, !food.favorite);
    reload();
  };

  return (
    <Screen>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="New food" onPress={() => router.push('/foods/new')} />
        </View>
        <View style={styles.action}>
          <Button title="New recipe" variant="secondary" onPress={() => router.push('/recipes/new')} />
        </View>
      </View>

      <Button title="Saved meals" variant="secondary" onPress={() => router.push('/saved-meals')} />

      <TextField label="Search" value={query} onChangeText={setQuery} keyboardType="default" />
      <ChipGroup options={FILTERS} value={filter} onChange={setFilter} />

      {visible.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          {data.length === 0 ? 'No foods yet. Add your first food.' : 'Nothing found.'}
        </ThemedText>
      ) : (
        visible.map((food) => (
          <Card key={food.id}>
            <View style={styles.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit ${food.name}`}
                onPress={() => open(food)}
                style={styles.info}
              >
                <ThemedText>{food.name}</ThemedText>
                <NutritionSummary
                  nutrition={food}
                  per={`${food.type === 'recipe' ? 'Recipe, ' : ''}${food.baseQuantity} ${food.unit}`}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={food.favorite ? `Remove ${food.name} from favorites` : `Favorite ${food.name}`}
                onPress={() => toggleFavorite(food)}
                hitSlop={spacing.two}
              >
                <SymbolView
                  name={{ android: 'star' }}
                  size={24}
                  tintColor={food.favorite ? theme.primarySoft : theme.border}
                />
              </Pressable>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  action: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.three,
  },
  info: {
    flex: 1,
    gap: spacing.half,
  },
});
