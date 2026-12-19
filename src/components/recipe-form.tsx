import { useState } from 'react';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip, ChipGroup } from '@/components/chip';
import type { SubmitOutcome } from '@/components/food-form';
import { FoodPicker } from '@/components/food-picker';
import { ItemRows, type ItemRow } from '@/components/item-rows';
import { NutritionSummary } from '@/components/nutrition-summary';
import { FOOD_UNIT_OPTIONS } from '@/components/options';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { parseDecimal } from '@/domain/parse-number';
import { recipeNutrition } from '@/domain/recipe';
import type { Food, FoodUnit, RecipeIngredient } from '@/domain/types';
import {
  validateRecipeInput,
  type RecipeField,
  type RecipeValues,
} from '@/domain/validation-diet';

interface RecipeFormProps {
  /** The recipe being edited with its ingredients, or null for a new one. */
  initial: { recipe: Food; ingredients: readonly RecipeIngredient[] } | null;
  /** Every food, to name the ingredients and to choose new ones. */
  foods: readonly Food[];
  recentIds: readonly string[];
  onSubmit: (values: RecipeValues) => Promise<SubmitOutcome>;
}

export function RecipeForm({ initial, foods, recentIds, onSubmit }: RecipeFormProps) {
  const [name, setName] = useState(initial?.recipe.name ?? '');
  const [unit, setUnit] = useState<FoodUnit | null>(initial?.recipe.unit ?? 'g');
  const [baseQuantity, setBaseQuantity] = useState(String(initial?.recipe.baseQuantity ?? 100));
  const [yieldQuantity, setYieldQuantity] = useState(
    initial?.recipe.yieldQuantity == null ? '' : String(initial.recipe.yieldQuantity),
  );
  const [ingredients, setIngredients] = useState<ItemRow[]>(
    () =>
      initial?.ingredients.map((item) => ({
        foodId: item.ingredientId,
        quantity: String(item.quantity),
      })) ?? [],
  );
  const [favorite, setFavorite] = useState(initial?.recipe.favorite ?? false);
  const [picking, setPicking] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<RecipeField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const foodsById = new Map(foods.map((food) => [food.id, food]));

  const estimate = (() => {
    const yieldValue = parseDecimal(yieldQuantity);
    const baseValue = parseDecimal(baseQuantity);
    if (yieldValue === null || baseValue === null) return null;
    const amounts = ingredients.flatMap((item) => {
      const food = foodsById.get(item.foodId);
      const quantity = parseDecimal(item.quantity);
      return food && quantity !== null ? [{ food, quantity }] : [];
    });
    return amounts.length === 0 ? null : recipeNutrition(amounts, yieldValue, baseValue);
  })();

  const ingredientErrors = Object.fromEntries(
    ingredients.map((_, index) => [index, errors[`ingredient:${index}`]]),
  );

  const submit = async () => {
    const result = validateRecipeInput({
      name,
      unit,
      baseQuantity,
      yieldQuantity,
      ingredients,
      favorite,
    });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    setSaveError(null);
    try {
      const outcome = await onSubmit(result.value);
      if (outcome === 'cancelled') setSaving(false);
    } catch (cause) {
      setSaveError(`Could not save: ${String(cause)}`);
      setSaving(false);
    }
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

      <Card title="Ingredients">
        {ingredients.length === 0 ? (
          <ThemedText themeColor="textSecondary">No ingredients yet.</ThemedText>
        ) : (
          <ItemRows
            items={ingredients}
            foodsById={foodsById}
            errors={ingredientErrors}
            onQuantityChange={(index, text) =>
              setIngredients((current) =>
                current.map((item, position) =>
                  position === index ? { ...item, quantity: text } : item,
                ),
              )
            }
            onRemove={(index) =>
              setIngredients((current) => current.filter((_, position) => position !== index))
            }
          />
        )}
        {errors.ingredients ? (
          <ThemedText type="small" themeColor="accentSoft">
            {errors.ingredients}
          </ThemedText>
        ) : null}
        <Button
          title={picking ? 'Close the list' : 'Add ingredient'}
          variant="secondary"
          onPress={() => setPicking((open) => !open)}
        />
      </Card>

      {picking ? (
        <FoodPicker
          foods={foods}
          recentIds={recentIds}
          foodsOnly
          excludeIds={ingredients.map((item) => item.foodId)}
          onPick={(food) => {
            setIngredients((current) => [
              ...current,
              { foodId: food.id, quantity: String(food.baseQuantity) },
            ]);
            setPicking(false);
          }}
        />
      ) : null}

      <TextField
        label="Yield (final weight or volume)"
        unit={unit ?? undefined}
        value={yieldQuantity}
        onChangeText={setYieldQuantity}
        error={errors.yieldQuantity}
      />
      <ThemedText type="small">Unit</ThemedText>
      <ChipGroup options={FOOD_UNIT_OPTIONS} value={unit} onChange={setUnit} />
      {errors.unit ? (
        <ThemedText type="small" themeColor="accentSoft">
          {errors.unit}
        </ThemedText>
      ) : null}
      <TextField
        label="Base quantity"
        unit={unit ?? undefined}
        value={baseQuantity}
        onChangeText={setBaseQuantity}
        error={errors.baseQuantity}
      />

      <Card title="Calculated for the base quantity">
        {estimate ? (
          <NutritionSummary nutrition={estimate} per={`${baseQuantity.trim()} ${unit ?? ''}`.trim()} />
        ) : (
          <ThemedText themeColor="textSecondary">
            Add ingredients and enter the yield to see the values.
          </ThemedText>
        )}
      </Card>

      <Chip label="Favorite" selected={favorite} onPress={() => setFavorite((value) => !value)} />

      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <Button title={saving ? 'Saving...' : 'Save recipe'} onPress={submit} disabled={saving} />
    </>
  );
}
