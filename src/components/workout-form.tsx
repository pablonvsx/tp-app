import { useState } from 'react';

import { Button } from '@/components/button';
import { ChipGroup } from '@/components/chip';
import { CARDIO_MODE_OPTIONS, WORKOUT_TYPE_OPTIONS } from '@/components/options';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { CardioMode, Workout, WorkoutType } from '@/domain/types';
import {
  validateWorkoutInput,
  type WorkoutField,
  type WorkoutValues,
} from '@/domain/validation-routine';

interface WorkoutFormProps {
  /** The workout being edited, or null for a new one. */
  initial: Workout | null;
  onSubmit: (values: WorkoutValues) => Promise<void>;
}

export function WorkoutForm({ initial, onSubmit }: WorkoutFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState<WorkoutType | null>(initial?.type ?? null);
  const [cardioMode, setCardioMode] = useState<CardioMode | null>(initial?.cardioMode ?? null);
  const [note, setNote] = useState(initial?.note ?? '');
  const [errors, setErrors] = useState<Partial<Record<WorkoutField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submit = async () => {
    const result = validateWorkoutInput({ name, type, cardioMode, note });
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

      <ThemedText type="small">Type</ThemedText>
      <ChipGroup options={WORKOUT_TYPE_OPTIONS} value={type} onChange={setType} />
      {errors.type ? (
        <ThemedText type="small" themeColor="accentSoft">
          {errors.type}
        </ThemedText>
      ) : null}

      {type === 'cardio' ? (
        <>
          <ThemedText type="small">Mode</ThemedText>
          <ChipGroup options={CARDIO_MODE_OPTIONS} value={cardioMode} onChange={setCardioMode} />
          {errors.cardioMode ? (
            <ThemedText type="small" themeColor="accentSoft">
              {errors.cardioMode}
            </ThemedText>
          ) : null}
        </>
      ) : null}

      <TextField
        label="Note (optional)"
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
      <Button title={saving ? 'Saving...' : 'Save workout'} onPress={submit} disabled={saving} />
    </>
  );
}
