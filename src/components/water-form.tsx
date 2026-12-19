import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DateField } from '@/components/date-field';
import { nowTime } from '@/components/local-date';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { TimeField } from '@/components/time-field';
import type { IsoDate, WaterLog } from '@/domain/types';
import { validateWaterInput, type WaterField, type WaterValues } from '@/domain/validation-diet';
import { spacing } from '@/theme/tokens';

interface WaterFormProps {
  /** The log being edited, or null to add one. */
  initial: WaterLog | null;
  /** Date for a new log. */
  date: IsoDate;
  today: IsoDate;
  onSubmit: (values: WaterValues) => Promise<void>;
  /** Only for an existing log. */
  onDelete?: () => Promise<void>;
  /** Only while editing: back to adding a new log. */
  onCancel?: () => void;
}

/** Adds a water log with any amount and time, or edits an existing one. */
export function WaterForm({ initial, date, today, onSubmit, onDelete, onCancel }: WaterFormProps) {
  const [logDate, setLogDate] = useState<string>(initial?.date ?? date);
  const [time, setTime] = useState<string>(initial?.time ?? nowTime());
  const [ml, setMl] = useState(initial ? String(initial.ml) : '');
  const [errors, setErrors] = useState<Partial<Record<WaterField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submit = async () => {
    const result = validateWaterInput({ date: logDate, time, ml }, today);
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
    Alert.alert('Delete this entry?', 'The day total is recalculated.', [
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
    <Card title={initial ? 'Edit entry' : 'Log an amount'}>
      <TextField
        label="Amount"
        unit="ml"
        value={ml}
        onChangeText={setMl}
        error={errors.ml}
        keyboardType="number-pad"
      />
      <DateField
        label="Date"
        value={logDate}
        onChange={setLogDate}
        error={errors.date}
        openAt={today}
        maximumDate={today}
      />
      <TimeField label="Time" value={time} onChange={setTime} error={errors.time} />
      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <View style={{ gap: spacing.two }}>
        <Button
          title={saving ? 'Saving...' : initial ? 'Save changes' : 'Add'}
          onPress={submit}
          disabled={saving}
        />
        {onDelete ? <Button title="Delete entry" variant="secondary" onPress={confirmDelete} /> : null}
        {onCancel ? <Button title="Cancel" variant="link" onPress={onCancel} /> : null}
      </View>
    </Card>
  );
}
