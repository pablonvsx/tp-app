import { useState } from 'react';

import { Button } from '@/components/button';
import { CategoryBadge } from '@/components/category-badge';
import { Chip, ChipGroup, MultiChipGroup } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { TimeField } from '@/components/time-field';
import type { Habit, HabitCategory } from '@/domain/types';
import { validateHabitInput, type HabitField, type HabitValues } from '@/domain/validation-routine';

interface HabitFormProps {
  /** The habit being edited, or null for a new one. */
  initial: Habit | null;
  categories: readonly HabitCategory[];
  onSubmit: (values: HabitValues) => Promise<void>;
  /** Opens the screen that creates categories, for when there are none. */
  onCreateCategory: () => void;
}

const DAY_OPTIONS = [
  { value: '0', label: 'Sun' },
  { value: '1', label: 'Mon' },
  { value: '2', label: 'Tue' },
  { value: '3', label: 'Wed' },
  { value: '4', label: 'Thu' },
  { value: '5', label: 'Fri' },
  { value: '6', label: 'Sat' },
] as const;

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

export function HabitForm({ initial, categories, onSubmit, onCreateCategory }: HabitFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(
    initial?.categoryId ?? (categories.length === 1 ? categories[0].id : null),
  );
  const [description, setDescription] = useState(initial?.description ?? '');
  const [why, setWhy] = useState(initial?.why ?? '');
  const [reminderOn, setReminderOn] = useState(initial?.reminderTime != null);
  const [reminderTime, setReminderTime] = useState(initial?.reminderTime ?? '08:00');
  const [reminderDays, setReminderDays] = useState<number[]>(
    initial?.reminderTime != null ? initial.reminderDays : EVERY_DAY,
  );
  const [errors, setErrors] = useState<Partial<Record<HabitField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submit = async () => {
    const result = validateHabitInput({
      name,
      categoryId,
      description,
      why,
      reminderOn,
      reminderTime,
      reminderDays,
    });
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

  return (
    <>
      <TextField label="Name" value={name} onChangeText={setName} error={errors.name} keyboardType="default" />

      <ThemedText type="small">Category</ThemedText>
      {categories.length === 0 ? (
        <>
          <ThemedText themeColor="textSecondary">A habit needs a category. Create one first.</ThemedText>
          <Button title="Create a category" variant="secondary" onPress={onCreateCategory} />
        </>
      ) : (
        <ChipGroup
          options={categories.map((category) => ({ value: category.id, label: category.name }))}
          value={categoryId}
          onChange={setCategoryId}
        />
      )}
      {categoryId !== null && categories.length > 0 ? (
        <CategoryChoice category={categories.find((category) => category.id === categoryId)} />
      ) : null}
      {errors.categoryId ? (
        <ThemedText type="small" themeColor="accentSoft">
          {errors.categoryId}
        </ThemedText>
      ) : null}

      <TextField
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        error={errors.description}
        keyboardType="default"
        multiline
      />
      <TextField
        label="Why? (optional)"
        hint="The reason for the habit"
        value={why}
        onChangeText={setWhy}
        error={errors.why}
        keyboardType="default"
        multiline
      />

      <Chip label="Reminder" selected={reminderOn} onPress={() => setReminderOn((value) => !value)} />
      {reminderOn ? (
        <>
          <TimeField label="Time" value={reminderTime} onChange={setReminderTime} error={errors.reminderTime} />
          <ThemedText type="small">Days</ThemedText>
          <MultiChipGroup
            options={DAY_OPTIONS}
            values={reminderDays.map(String)}
            onChange={(values) => setReminderDays(values.map(Number))}
          />
          {errors.reminderDays ? (
            <ThemedText type="small" themeColor="accentSoft">
              {errors.reminderDays}
            </ThemedText>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            The notification shows only the name of the habit.
          </ThemedText>
        </>
      ) : null}

      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <Button title={saving ? 'Saving...' : 'Save habit'} onPress={submit} disabled={saving} />
    </>
  );
}

/** The color and icon of the chosen category, to tell similar names apart. */
function CategoryChoice({ category }: { category: HabitCategory | undefined }) {
  if (!category) return null;
  return <CategoryBadge color={category.color} icon={category.icon} size={24} />;
}
