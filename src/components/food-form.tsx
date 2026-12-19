import { useState } from 'react';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip, ChipGroup } from '@/components/chip';
import { FOOD_UNIT_OPTIONS } from '@/components/options';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { Food, FoodUnit } from '@/domain/types';
import {
  validateFoodInput,
  type FoodField,
  type FoodValues,
} from '@/domain/validation-diet';

/** `cancelled` leaves the form open, for example when the user backs out of a question. */
export type SubmitOutcome = 'saved' | 'cancelled';

interface FoodFormProps {
  /** The food being edited, or null for a new one. */
  initial: Food | null;
  /** The name a new food starts with, such as what was being searched. */
  defaultName?: string;
  onSubmit: (values: FoodValues) => Promise<SubmitOutcome>;
}

const asText = (value: number | null | undefined) => (value == null ? '' : String(value));

export function FoodForm({ initial, defaultName = '', onSubmit }: FoodFormProps) {
  const [name, setName] = useState(initial?.name ?? defaultName);
  const [unit, setUnit] = useState<FoodUnit | null>(initial?.unit ?? 'g');
  const [baseQuantity, setBaseQuantity] = useState(asText(initial?.baseQuantity ?? 100));
  const [kcal, setKcal] = useState(asText(initial?.kcal));
  const [protein, setProtein] = useState(asText(initial?.protein));
  const [carbohydrate, setCarbohydrate] = useState(asText(initial?.carbohydrate));
  const [fat, setFat] = useState(asText(initial?.fat));
  const [fiber, setFiber] = useState(asText(initial?.fiber));
  const [favorite, setFavorite] = useState(initial?.favorite ?? false);
  const [errors, setErrors] = useState<Partial<Record<FoodField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submit = async () => {
    const result = validateFoodInput({
      name,
      unit,
      baseQuantity,
      kcal,
      protein,
      carbohydrate,
      fat,
      fiber,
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

      <Card title={`Nutrition per ${baseQuantity.trim() || '...'} ${unit ?? ''}`.trim()}>
        <TextField label="Calories" unit="kcal" value={kcal} onChangeText={setKcal} error={errors.kcal} />
        <TextField label="Protein" unit="g" value={protein} onChangeText={setProtein} error={errors.protein} />
        <TextField
          label="Carbohydrate"
          unit="g"
          value={carbohydrate}
          onChangeText={setCarbohydrate}
          error={errors.carbohydrate}
        />
        <TextField label="Fat" unit="g" value={fat} onChangeText={setFat} error={errors.fat} />
        <TextField
          label="Fiber (optional)"
          unit="g"
          value={fiber}
          onChangeText={setFiber}
          error={errors.fiber}
        />
      </Card>

      <Chip label="Favorite" selected={favorite} onPress={() => setFavorite((value) => !value)} />

      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <Button title={saving ? 'Saving...' : 'Save food'} onPress={submit} disabled={saving} />
    </>
  );
}
