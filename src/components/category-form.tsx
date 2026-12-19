import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { CategoryColorPicker } from '@/components/category-color-picker';
import { CategoryIconPicker } from '@/components/category-icon-picker';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { HabitCategory } from '@/domain/types';
import {
  validateCategoryInput,
  type CategoryField,
  type CategoryValues,
} from '@/domain/validation-routine';
import { spacing } from '@/theme/tokens';

interface CategoryFormProps {
  /** The category being edited, or null for a new one. */
  initial: Pick<HabitCategory, 'name' | 'color' | 'icon'> | null;
  /** Names of the other categories, so a name is not used twice. */
  otherNames: readonly string[];
  submitLabel: string;
  onSubmit: (values: CategoryValues) => Promise<void>;
  onCancel?: () => void;
}

/** Name, color and optional icon of a habit category. */
export function CategoryForm({ initial, otherNames, submitLabel, onSubmit, onCancel }: CategoryFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState<string | null>(initial?.color ?? null);
  const [icon, setIcon] = useState<string | null>(initial?.icon ?? null);
  const [errors, setErrors] = useState<Partial<Record<CategoryField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submit = async () => {
    const result = validateCategoryInput({ name, color, icon }, otherNames);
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
    <View style={{ gap: spacing.three }}>
      <TextField label="Name" value={name} onChangeText={setName} error={errors.name} keyboardType="default" />

      <ThemedText type="small">Color</ThemedText>
      <CategoryColorPicker value={color} onChange={setColor} />
      {errors.color ? (
        <ThemedText type="small" themeColor="accentSoft">
          {errors.color}
        </ThemedText>
      ) : null}

      <ThemedText type="small">Icon (optional)</ThemedText>
      <CategoryIconPicker value={icon} onChange={setIcon} />

      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <Button title={saving ? 'Saving...' : submitLabel} onPress={submit} disabled={saving} />
      {onCancel ? <Button title="Cancel" variant="link" onPress={onCancel} /> : null}
    </View>
  );
}
