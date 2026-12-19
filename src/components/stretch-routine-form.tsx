import { useState } from 'react';

import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { StretchRoutine } from '@/domain/types';
import {
  validateStretchRoutineInput,
  type StretchRoutineField,
  type StretchRoutineValues,
} from '@/domain/validation-routine';

interface StretchRoutineFormProps {
  /** The routine being edited, or null for a new one. */
  initial: StretchRoutine | null;
  onSubmit: (values: StretchRoutineValues) => Promise<void>;
}

export function StretchRoutineForm({ initial, onSubmit }: StretchRoutineFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [errors, setErrors] = useState<Partial<Record<StretchRoutineField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submit = async () => {
    const result = validateStretchRoutineInput({ name, note });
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
      <Button title={saving ? 'Saving...' : 'Save routine'} onPress={submit} disabled={saving} />
    </>
  );
}
