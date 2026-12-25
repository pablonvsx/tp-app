import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChipGroup } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FoodForm } from '@/components/food-form';
import { FoodPicker } from '@/components/food-picker';
import { ItemRows, type ItemRow } from '@/components/item-rows';
import { nowTime } from '@/components/local-date';
import { LogModal } from '@/components/log-modal';
import { NutritionSummary } from '@/components/nutrition-summary';
import { QualityPicker } from '@/components/quality-picker';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { TimeField } from '@/components/time-field';
import type { MealDayInfo, MealFormServices } from '@/db/meal-day';
import { isOtherMealType } from '@/db/repositories/meal-type-repository';
import { isValidIsoDate } from '@/domain/dates';
import { formatKcal } from '@/domain/format';
import { foodNutrition, scaleNutrition, sumNutrition } from '@/domain/nutrition';
import { parseDecimal } from '@/domain/parse-number';
import { planItemsForMealType, planItemsNutrition, remainingForDay } from '@/domain/plan';
import type { Food, IsoDate, Meal, MealQuality, MealType, Nutrition, SavedMeal } from '@/domain/types';
import {
  validateMealInput,
  type FoodValues,
  type MealField,
  type MealValues,
} from '@/domain/validation-diet';
import { spacing } from '@/theme/tokens';

interface MealFormProps {
  /** The meal being edited, or null for a new one. */
  initial: Meal | null;
  /** Starting values for a new meal. */
  defaults?: { date?: IsoDate };
  mealTypes: readonly MealType[];
  foods: readonly Food[];
  recentIds: readonly string[];
  savedMeals: readonly SavedMeal[];
  /** Must keep the same identity between renders. */
  services: MealFormServices;
  today: IsoDate;
  /** Registers a food that was missing, without leaving the meal. */
  onCreateFood: (values: FoodValues) => Promise<Food>;
  onSubmit: (values: MealValues) => Promise<void>;
  /** Opens the screen that adds, renames and reorders meal types. */
  onEditMealTypes?: () => void;
  /** Only for an existing meal. */
  onDelete?: () => Promise<void>;
}

export function MealForm({
  initial,
  defaults,
  mealTypes,
  foods,
  recentIds,
  savedMeals,
  services,
  today,
  onCreateFood,
  onSubmit,
  onEditMealTypes,
  onDelete,
}: MealFormProps) {
  const [mealTypeId, setMealTypeId] = useState<string | null>(initial?.mealTypeId ?? null);
  const [date, setDate] = useState<string>(initial?.date ?? defaults?.date ?? today);
  const [time, setTime] = useState<string>(initial?.time ?? nowTime());
  const [items, setItems] = useState<ItemRow[]>(
    () =>
      initial?.items.map((item) => ({ foodId: item.foodId, quantity: String(item.quantity) })) ??
      [],
  );
  const [note, setNote] = useState(initial?.note ?? '');
  const [quality, setQuality] = useState<MealQuality | null>(initial?.quality ?? null);
  const [picking, setPicking] = useState(false);
  // The name typed for a food being registered here, or null when the pop-up is closed.
  const [newFoodName, setNewFoodName] = useState<string | null>(null);
  const [createdFoods, setCreatedFoods] = useState<Food[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [day, setDay] = useState<MealDayInfo | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<MealField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const initialId = initial?.id;
  useEffect(() => {
    if (!isValidIsoDate(date)) return;
    let active = true;
    services
      .loadDay(date, initialId)
      .then((info) => {
        if (active) setDay(info);
      })
      .catch(() => {
        if (active) setDay(null);
      });
    return () => {
      active = false;
    };
  }, [date, services, initialId]);

  // `foods` only includes the ones registered here after the screen loads again.
  const allFoods = [...foods, ...createdFoods.filter((created) => !foods.some((food) => food.id === created.id))];
  const foodsById = new Map(allFoods.map((food) => [food.id, food]));
  const storedByFood = new Map(initial?.items.map((item) => [item.foodId, item]) ?? []);

  /** Items that were already in this meal keep the values they copied when logged. */
  const rowNutrition = (row: ItemRow): Nutrition | null => {
    const quantity = parseDecimal(row.quantity);
    if (quantity === null) return null;
    const stored = storedByFood.get(row.foodId);
    if (stored) return scaleNutrition(stored, stored.baseQuantity, quantity);
    const food = foodsById.get(row.foodId);
    return food ? foodNutrition(food, quantity) : null;
  };

  const total = sumNutrition(
    items.flatMap((row) => {
      const nutrition = rowNutrition(row);
      return nutrition ? [nutrition] : [];
    }),
  );
  const kcalLeft = day?.plan ? remainingForDay(day.plan, sumNutrition([day.eaten, total])).kcal : null;

  const planned =
    mealTypeId && day && !isOtherMealType(mealTypeId) ? planItemsForMealType(day.planItems, mealTypeId) : [];

  const usePlanned = () => {
    setItems(planned.map((item) => ({ foodId: item.foodId, quantity: String(item.quantity) })));
    setNotice(null);
  };

  const repeatPrevious = async () => {
    if (!mealTypeId) return;
    const previous = await services.loadPrevious(mealTypeId, { date, time });
    if (!previous) {
      setNotice('No earlier meal of this type to repeat.');
      return;
    }
    setItems(previous.items.map((item) => ({ foodId: item.foodId, quantity: String(item.quantity) })));
    setNotice(null);
  };

  /** Adds the foods of a saved meal. A food already in the meal gets the quantities added up. */
  const addSavedMeal = (saved: SavedMeal) => {
    setItems((current) => {
      const next = [...current];
      for (const item of saved.items) {
        const index = next.findIndex((row) => row.foodId === item.foodId);
        if (index === -1) {
          next.push({ foodId: item.foodId, quantity: String(item.quantity) });
          continue;
        }
        const existing = parseDecimal(next[index].quantity);
        const sum = existing === null ? item.quantity : Math.round((existing + item.quantity) * 100) / 100;
        next[index] = { ...next[index], quantity: String(sum) };
      }
      return next;
    });
    setShowSaved(false);
    setNotice(null);
  };

  const addFood = (food: Food) => {
    setItems((current) => [...current, { foodId: food.id, quantity: String(food.baseQuantity) }]);
    setPicking(false);
  };

  const submit = async () => {
    const result = validateMealInput({ mealTypeId, date, time, note, quality, items }, today);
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
    Alert.alert('Delete this meal?', 'The day totals are recalculated.', [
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
      <ChipGroup
        compact
        options={mealTypes.map((type) => ({ value: type.id, label: type.name }))}
        value={mealTypeId}
        onChange={(value) => {
          setMealTypeId(value);
          setNotice(null);
        }}
      />
      {errors.mealTypeId ? (
        <ThemedText type="small" themeColor="accentSoft">
          {errors.mealTypeId}
        </ThemedText>
      ) : null}
      {onEditMealTypes ? <Button title="Edit meal types" variant="link" onPress={onEditMealTypes} /> : null}

      <DateField
        label="Date"
        value={date}
        onChange={setDate}
        error={errors.date}
        openAt={today}
        maximumDate={today}
      />
      <TimeField label="Time" value={time} onChange={setTime} error={errors.time} />

      <View style={{ flexDirection: 'row', gap: spacing.two }}>
        <View style={{ flex: 1 }}>
          <Button
            title="Use planned meal"
            variant="secondary"
            disabled={planned.length === 0}
            onPress={usePlanned}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="Repeat previous"
            variant="secondary"
            disabled={mealTypeId === null}
            onPress={repeatPrevious}
          />
        </View>
      </View>
      {notice ? (
        <ThemedText type="small" themeColor="textSecondary">
          {notice}
        </ThemedText>
      ) : null}

      <Card title="In this meal">
        {items.length === 0 ? (
          <ThemedText themeColor="textSecondary">No items yet.</ThemedText>
        ) : (
          <ItemRows
            items={items}
            foodsById={foodsById}
            errors={Object.fromEntries(items.map((_, index) => [index, errors[`item:${index}`]]))}
            kcalFor={(row) => rowNutrition(row)?.kcal ?? null}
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
          onPress={() => {
            setPicking((open) => !open);
            setShowSaved(false);
          }}
        />
        {savedMeals.length > 0 ? (
          <Button
            title={showSaved ? 'Close saved meals' : 'Add a saved meal'}
            variant="secondary"
            onPress={() => {
              setShowSaved((open) => !open);
              setPicking(false);
            }}
          />
        ) : null}
      </Card>

      {showSaved ? (
        <Card title="Saved meals">
          {savedMeals.map((saved) => (
            <Pressable
              key={saved.id}
              accessibilityRole="button"
              accessibilityLabel={`Add ${saved.name}`}
              onPress={() => addSavedMeal(saved)}
              style={{ paddingVertical: spacing.two, gap: spacing.half }}
            >
              <ThemedText>{saved.name}</ThemedText>
              <NutritionSummary nutrition={planItemsNutrition(saved.items, foodsById)} />
            </Pressable>
          ))}
        </Card>
      ) : null}

      {picking ? (
        <FoodPicker
          foods={allFoods}
          recentIds={recentIds}
          excludeIds={items.map((item) => item.foodId)}
          onPick={addFood}
          onCreate={setNewFoodName}
        />
      ) : null}

      {newFoodName !== null ? (
        <LogModal title="New food" onClose={() => setNewFoodName(null)}>
          <FoodForm
            initial={null}
            defaultName={newFoodName}
            onSubmit={async (values) => {
              const food = await onCreateFood(values);
              setCreatedFoods((current) => [...current, food]);
              addFood(food);
              setNewFoodName(null);
              return 'saved';
            }}
          />
          <Button title="Cancel" variant="link" onPress={() => setNewFoodName(null)} />
        </LogModal>
      ) : null}

      <Card title="Total">
        <ThemedText>{formatKcal(total.kcal)} kcal</ThemedText>
        <NutritionSummary nutrition={total} />
        {kcalLeft !== null ? (
          <ThemedText type="small" themeColor="textSecondary">
            {kcalLeft >= 0
              ? `After saving, ${formatKcal(kcalLeft)} kcal left`
              : `After saving, ${formatKcal(-kcalLeft)} kcal over the plan`}
          </ThemedText>
        ) : null}
      </Card>

      <ThemedText type="small">Quality</ThemedText>
      <QualityPicker value={quality} onChange={setQuality} />

      <TextField
        label="Note"
        value={note}
        onChangeText={setNote}
        error={errors.note}
        keyboardType="default"
      />

      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <Button
        title={saving ? 'Saving...' : initial ? 'Save changes' : 'Save meal'}
        onPress={submit}
        disabled={saving}
      />
      {onDelete ? <Button title="Delete meal" variant="secondary" onPress={confirmDelete} /> : null}
    </>
  );
}
