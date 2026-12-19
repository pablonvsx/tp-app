import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button } from '@/components/button';
import { ChipGroup } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { LogModal } from '@/components/log-modal';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { IsoDate, StretchLog, StretchRoutine } from '@/domain/types';
import {
  validateStretchLogInput,
  type StretchLogField,
  type StretchLogValues,
} from '@/domain/validation-routine';
import { spacing } from '@/theme/tokens';

interface StretchLogModalProps {
  routine: Pick<StretchRoutine, 'id' | 'name'>;
  /** When given, the pop-up shows these to choose which routine is being logged. */
  choices?: {
    routines: readonly Pick<StretchRoutine, 'id' | 'name'>[];
    onChoose: (id: string) => void;
  };
  /** The log being edited, or null to log a new one (dated today, and the date can change). */
  initial: StretchLog | null;
  today: IsoDate;
  onSubmit: (values: StretchLogValues) => Promise<void>;
  /** Only for an existing log. */
  onDelete?: () => Promise<void>;
  onClose: () => void;
}

/** The pop-up of "Log" on a stretching routine, and of "Edit" on a history line. */
export function StretchLogModal({
  routine,
  choices,
  initial,
  today,
  onSubmit,
  onDelete,
  onClose,
}: StretchLogModalProps) {
  const [date, setDate] = useState<string>(initial?.date ?? today);
  const [duration, setDuration] = useState(
    initial?.durationMin == null ? '' : String(initial.durationMin),
  );
  const [note, setNote] = useState(initial?.note ?? '');
  const [errors, setErrors] = useState<Partial<Record<StretchLogField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submit = async () => {
    const result = validateStretchLogInput({ date, duration, note }, today);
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
    Alert.alert('Delete this entry?', 'The month count is recalculated.', [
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
    <LogModal
      title={choices ? 'Log stretching' : initial ? `Edit ${routine.name}` : `Log ${routine.name}`}
      onClose={onClose}
    >
      {choices ? (
        <ChipGroup
          options={choices.routines.map((option) => ({ value: option.id, label: option.name }))}
          value={routine.id}
          onChange={choices.onChoose}
        />
      ) : null}
      <TextField
        label="Duration (optional)"
        unit="min"
        value={duration}
        onChangeText={setDuration}
        error={errors.duration}
        keyboardType="number-pad"
      />
      <DateField
        label="Date"
        value={date}
        onChange={setDate}
        error={errors.date}
        openAt={today}
        maximumDate={today}
      />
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
      <View style={{ gap: spacing.two }}>
        <Button title={saving ? 'Saving...' : 'Save'} onPress={submit} disabled={saving} />
        {onDelete ? <Button title="Delete entry" variant="secondary" onPress={confirmDelete} /> : null}
        <Button title="Cancel" variant="link" onPress={onClose} />
      </View>
    </LogModal>
  );
}
