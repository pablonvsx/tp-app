import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChipGroup } from '@/components/chip';
import { NutritionSummary } from '@/components/nutrition-summary';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { searchFoods, type FoodFilter } from '@/domain/food-search';
import type { Food } from '@/domain/types';
import { spacing } from '@/theme/tokens';

interface FoodPickerProps {
  /** Every food, archived ones included: archived foods are hidden here. */
  foods: readonly Food[];
  /** Ids of recently logged foods, most recent first. */
  recentIds: readonly string[];
  onPick: (food: Food) => void;
  /** Hides recipes, for recipe ingredients. */
  foodsOnly?: boolean;
  /** Foods already in the list. */
  excludeIds?: readonly string[];
  /** Offers to register a food that is missing, starting from the searched name. */
  onCreate?: (name: string) => void;
}

const MAX_RESULTS = 20;

/** Search with filters, to choose a food or a recipe. Favorites and recent foods come first. */
export function FoodPicker({
  foods,
  recentIds,
  onPick,
  foodsOnly = false,
  excludeIds = [],
  onCreate,
}: FoodPickerProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FoodFilter>('all');

  const filters: { value: FoodFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'recent', label: 'Recent' },
    { value: 'favorites', label: 'Favorites' },
    ...(foodsOnly ? [] : [{ value: 'recipes' as const, label: 'Recipes' }]),
  ];

  const candidates = foods.filter(
    (food) => !excludeIds.includes(food.id) && (!foodsOnly || food.type === 'food'),
  );
  const results = searchFoods(candidates, { query, filter, recentIds });

  return (
    <Card title="Choose a food">
      <TextField label="Search" value={query} onChangeText={setQuery} keyboardType="default" />
      <ChipGroup options={filters} value={filter} onChange={setFilter} />
      {onCreate ? (
        <Button title="+ New food" variant="secondary" onPress={() => onCreate(query.trim())} />
      ) : null}
      {results.length === 0 ? (
        <ThemedText themeColor="textSecondary">Nothing found.</ThemedText>
      ) : (
        <View style={styles.list}>
          {results.slice(0, MAX_RESULTS).map((food) => (
            <Pressable
              key={food.id}
              accessibilityRole="button"
              accessibilityLabel={`Add ${food.name}`}
              onPress={() => onPick(food)}
              style={styles.row}
            >
              <ThemedText>{food.name}</ThemedText>
              <NutritionSummary nutrition={food} per={`${food.baseQuantity} ${food.unit}`} />
            </Pressable>
          ))}
          {results.length > MAX_RESULTS ? (
            <ThemedText type="small" themeColor="textSecondary">
              Showing {MAX_RESULTS} of {results.length}. Type to narrow the list.
            </ThemedText>
          ) : null}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.one,
  },
  row: {
    paddingVertical: spacing.two,
    gap: spacing.half,
  },
});
