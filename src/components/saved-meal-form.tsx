import { useState } from 'react';
import { Alert } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { FoodPicker } from '@/components/food-picker';
import { ItemRows, type ItemRow } from '@/components/item-rows';
import { NutritionSummary } from '@/components/nutrition-summary';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { parseDecimal } from '@/domain/parse-number';
import { planItemsNutrition } from '@/domain/plan';
import type { Food, SavedMeal } from '@/domain/types';
import {
  validateSavedMealInput,
  type SavedMealField,
  type SavedMealValues,
} from '@/domain/validation-diet';

interface SavedMealFormProps {
  /** The saved meal being edited, or null for a new one. */
  initial: SavedMeal | null;
  foods: readonly Food[];
  recentIds: readonly string[];
  onSubmit: (values: SavedMealValues) => Promise<void>;
  /** Only for an existing saved meal. */
  onDelete?: () => Promise<void>;
}

export function SavedMealForm({ initial, foods, recentIds, onSubmit, onDelete }: SavedMealFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [items, setItems] = useState<ItemRow[]>(
    () => initial?.items.map((item) => ({ foodId: item.foodId, quantity: String(item.quantity) })) ?? [],
  );
  const [picking, setPicking] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<SavedMealField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const foodsById = new Map(foods.map((food) => [food.id, food]));
  const total = planItemsNutrition(
    items.flatMap((item) => {
      const quantity = parseDecimal(item.quantity);
      return quantity === null ? [] : [{ foodId: item.foodId, quantity }];
    }),
    foodsById,
  );

  const submit = async () => {
    const result = validateSavedMealInput({ name, items });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    setSaveError(null);
    try {
      await onSubmit(result.value);
    } catch (cause) {
      setSaveError(`Could not save: ${String(cause)}`);
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    Alert.alert('Delete this saved meal?', 'Meals already logged are not changed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          onDelete?.().catch((cause) => setSaveError(`Could not delete: ${String(cause)}`));
        },
      },
    ]);
  };

  return (
    <>
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        error={errors.name}
        keyboardType="default"
      />

      <Card title="Items">
        {items.length === 0 ? (
          <ThemedText themeColor="textSecondary">No items yet.</ThemedText>
        ) : (
          <ItemRows
            items={items}
            foodsById={foodsById}
            errors={Object.fromEntries(items.map((_, index) => [index, errors[`item:${index}`]]))}
            onQuantityChange={(index, text) =>
              setItems((current) =>
                current.map((item, position) => (position === index ? { ...item, quantity: text } : item)),
              )
            }
            onRemove={(index) => setItems((current) => current.filter((_, position) => position !== index))}
          />
        )}
        {errors.items ? (
          <ThemedText type="small" themeColor="accentSoft">
            {errors.items}
          </ThemedText>
        ) : null}
        <Button
          title={picking ? 'Close the list' : 'Add item'}
          variant="secondary"
          onPress={() => setPicking((open) => !open)}
        />
      </Card>

      {picking ? (
        <FoodPicker
          foods={foods}
          recentIds={recentIds}
          excludeIds={items.map((item) => item.foodId)}
          onPick={(food) => {
            setItems((current) => [...current, { foodId: food.id, quantity: String(food.baseQuantity) }]);
            setPicking(false);
          }}
        />
      ) : null}

      <Card title="Total">
        <NutritionSummary nutrition={total} />
      </Card>

      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <Button title={saving ? 'Saving...' : 'Save meal'} onPress={submit} disabled={saving} />
      {onDelete ? <Button title="Delete saved meal" variant="secondary" onPress={confirmDelete} /> : null}
    </>
  );
}
