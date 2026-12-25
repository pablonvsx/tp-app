import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { FoodPicker } from '@/components/food-picker';
import { ItemRows } from '@/components/item-rows';
import { MacroSlider } from '@/components/macro-slider';
import { NutritionSummary } from '@/components/nutrition-summary';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { formatDisplayDate } from '@/domain/dates';
import { formatKcal } from '@/domain/format';
import {
  exceedsKcal,
  fitMacros,
  limitMacroInput,
  macrosKcal,
  maxMacroGrams,
  type Macro,
} from '@/domain/macros';
import { parseDecimal } from '@/domain/parse-number';
import { planItemsNutrition } from '@/domain/plan';
import type { Food, MealType, Plan, PlanItem } from '@/domain/types';
import {
  planKcalBudget,
  validatePlanInput,
  validatePlanItems,
  type PlanField,
  type PlanItemInput,
  type PlanItemValues,
  type PlanValues,
} from '@/domain/validation-diet';
import { spacing } from '@/theme/tokens';

interface PlanFormProps {
  /** The plan in effect today, or null when there is none yet. */
  plan: Plan | null;
  /** The reference items of that plan. */
  initialItems: readonly PlanItem[];
  /** The types that have a reference meal. "Other" is not among them. */
  mealTypes: readonly MealType[];
  foods: readonly Food[];
  recentIds: readonly string[];
  onSubmit: (values: PlanValues, items: PlanItemValues[]) => Promise<void>;
  /** Opens the screen that adds, renames and reorders meal types. */
  onEditMealTypes?: () => void;
}

const asText = (value: number | undefined) => (value === undefined ? '' : String(value));

const MACRO_FIELDS: readonly { macro: Macro; label: string }[] = [
  { macro: 'protein', label: 'Protein' },
  { macro: 'carbohydrate', label: 'Carbohydrate' },
  { macro: 'fat', label: 'Fat' },
];

export function PlanForm({
  plan,
  initialItems,
  mealTypes,
  foods,
  recentIds,
  onSubmit,
  onEditMealTypes,
}: PlanFormProps) {
  const [kcal, setKcal] = useState(asText(plan?.kcal));
  const [waterMl, setWaterMl] = useState(asText(plan?.waterMl));
  const [macros, setMacros] = useState<Record<Macro, string>>(() => ({
    protein: asText(plan?.protein),
    carbohydrate: asText(plan?.carbohydrate),
    fat: asText(plan?.fat),
  }));
  const [items, setItems] = useState<PlanItemInput[]>(() =>
    initialItems.map((item) => ({
      mealTypeId: item.mealTypeId,
      foodId: item.foodId,
      quantity: String(item.quantity),
    })),
  );
  const [editing, setEditing] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<PlanField | `item:${number}`, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const foodsById = new Map(foods.map((food) => [food.id, food]));

  const quantityOf = (item: PlanItemInput) => parseDecimal(item.quantity);
  const readableItems = items.flatMap((item) => {
    const quantity = quantityOf(item);
    return quantity === null ? [] : [{ mealTypeId: item.mealTypeId, foodId: item.foodId, quantity }];
  });
  const total = planItemsNutrition(readableItems, foodsById);
  const target = parseDecimal(kcal);

  // A blank or unreadable macro counts as zero until it is filled in.
  const grams = {
    protein: parseDecimal(macros.protein) ?? 0,
    carbohydrate: parseDecimal(macros.carbohydrate) ?? 0,
    fat: parseDecimal(macros.fat) ?? 0,
  };
  const budget = planKcalBudget(kcal);
  const macroKcal = macrosKcal(grams);
  const over = budget !== null && exceedsKcal(budget, grams);

  const changeMacro = (macro: Macro, text: string) =>
    setMacros((current) => ({
      ...current,
      [macro]:
        budget === null
          ? text
          : limitMacroInput(current[macro], text, maxMacroGrams(budget, macro, grams)),
    }));

  const fitToCalories = () => {
    if (budget === null) return;
    const fitted = fitMacros(budget, grams);
    setMacros({
      protein: String(fitted.protein),
      carbohydrate: String(fitted.carbohydrate),
      fat: String(fitted.fat),
    });
  };

  const submit = async () => {
    const targets = validatePlanInput({ kcal, ...macros, waterMl });
    const reference = validatePlanItems(items);
    if (!targets.ok || !reference.ok) {
      setErrors({ ...(targets.ok ? {} : targets.errors), ...(reference.ok ? {} : reference.errors) });
      if (!reference.ok) {
        // Open the first meal type with a problem, so its message is visible.
        const first = Number(Object.keys(reference.errors)[0].split(':')[1]);
        setEditing(items[first].mealTypeId);
        setPicking(false);
      }
      return;
    }
    setErrors({});
    setSaving(true);
    setSaveError(null);
    try {
      await onSubmit(targets.value, reference.value);
    } catch (cause) {
      setSaveError(`Could not save: ${String(cause)}`);
      setSaving(false);
    }
  };

  const startEditing = (mealTypeId: string) => {
    setEditing((current) => (current === mealTypeId ? null : mealTypeId));
    setPicking(false);
  };

  return (
    <>
      <ThemedText themeColor="textSecondary">
        {plan ? `In effect since ${formatDisplayDate(plan.effectiveFrom)}` : 'No plan yet'}
      </ThemedText>

      <Card title="Daily targets">
        <TextField label="Calories" unit="kcal" value={kcal} onChangeText={setKcal} error={errors.kcal} />
        <TextField label="Water" unit="ml" value={waterMl} onChangeText={setWaterMl} error={errors.waterMl} />
        {MACRO_FIELDS.map(({ macro, label }) => {
          const max = budget === null ? null : maxMacroGrams(budget, macro, grams);
          return (
            <View key={macro} style={{ gap: spacing.one }}>
              <TextField
                label={label}
                unit="g"
                hint={max === null ? undefined : `max ${max} g`}
                value={macros[macro]}
                onChangeText={(text) => changeMacro(macro, text)}
                error={errors[macro]}
              />
              {max === null ? null : (
                <MacroSlider
                  label={label}
                  value={grams[macro]}
                  max={max}
                  onChange={(value) => setMacros((current) => ({ ...current, [macro]: String(value) }))}
                />
              )}
            </View>
          );
        })}
        <ThemedText type="small" themeColor={over ? 'accentSoft' : 'textSecondary'}>
          {budget === null
            ? `${formatKcal(macroKcal)} kcal from macros`
            : over
              ? `Macros are ${formatKcal(Math.ceil(macroKcal - budget))} kcal over the target`
              : `${formatKcal(budget - macroKcal)} kcal left to distribute`}
        </ThemedText>
        {over ? (
          <Button title="Fit macros to calories" variant="secondary" onPress={fitToCalories} />
        ) : null}
      </Card>

      <ThemedText type="subtitle">Reference meals</ThemedText>
      {onEditMealTypes ? <Button title="Edit meal types" variant="link" onPress={onEditMealTypes} /> : null}
      {mealTypes.map((type) => {
        const rows = items
          .map((item, position) => ({ ...item, position }))
          .filter((item) => item.mealTypeId === type.id);
        const nutrition = planItemsNutrition(
          rows.flatMap((row) => {
            const quantity = quantityOf(row);
            return quantity === null ? [] : [{ foodId: row.foodId, quantity }];
          }),
          foodsById,
        );
        const open = editing === type.id;

        return (
          <Card key={type.id} title={type.name}>
            <ThemedText themeColor="textSecondary">
              {rows.length === 0
                ? 'No items'
                : `${rows.length} ${rows.length === 1 ? 'item' : 'items'} · ${formatKcal(nutrition.kcal)} kcal`}
            </ThemedText>
            {open ? (
              <View style={{ gap: spacing.three }}>
                <ItemRows
                  items={rows}
                  foodsById={foodsById}
                  errors={Object.fromEntries(rows.map((row, index) => [index, errors[`item:${row.position}`]]))}
                  onQuantityChange={(index, text) =>
                    setItems((current) =>
                      current.map((item, position) =>
                        position === rows[index].position ? { ...item, quantity: text } : item,
                      ),
                    )
                  }
                  onRemove={(index) =>
                    setItems((current) => current.filter((_, position) => position !== rows[index].position))
                  }
                />
                <Button
                  title={picking ? 'Close the list' : 'Add item'}
                  variant="secondary"
                  onPress={() => setPicking((value) => !value)}
                />
                {picking ? (
                  <FoodPicker
                    foods={foods}
                    recentIds={recentIds}
                    excludeIds={rows.map((row) => row.foodId)}
                    onPick={(food) => {
                      setItems((current) => [
                        ...current,
                        { mealTypeId: type.id, foodId: food.id, quantity: String(food.baseQuantity) },
                      ]);
                      setPicking(false);
                    }}
                  />
                ) : null}
              </View>
            ) : null}
            <Button
              title={open ? 'Done' : rows.length === 0 ? 'Add' : 'Edit'}
              variant={open ? 'primary' : 'secondary'}
              onPress={() => startEditing(type.id)}
            />
          </Card>
        );
      })}

      <Card title="Reference meals total">
        <ThemedText>
          {target === null
            ? `${formatKcal(total.kcal)} kcal`
            : `${formatKcal(total.kcal)} of ${formatKcal(target)} kcal`}
        </ThemedText>
        <NutritionSummary nutrition={total} />
      </Card>

      <ThemedText type="small" themeColor="textSecondary">
        Previous days keep the plan that was in effect on them.
      </ThemedText>
      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <Button title={saving ? 'Saving...' : 'Save as new plan'} onPress={submit} disabled={saving} />
    </>
  );
}
