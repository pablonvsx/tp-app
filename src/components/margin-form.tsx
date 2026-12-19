import { useState } from 'react';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { validateMarginInput } from '@/domain/validation';

interface MarginFormProps {
  initial: number;
  onSave: (marginKcal: number) => Promise<void>;
}

/** The margin around the expenditure that still counts as a balanced day. */
export function MarginForm({ initial, onSave }: MarginFormProps) {
  const [text, setText] = useState(String(initial));
  const [error, setError] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);

  const save = async () => {
    const result = validateMarginInput(text);
    if (!result.ok) {
      setError(result.errors.margin);
      setSaved(false);
      return;
    }
    setError(undefined);
    try {
      await onSave(result.value);
      setSaved(true);
    } catch (cause) {
      setError(`Could not save: ${String(cause)}`);
    }
  };

  return (
    <Card title="Calorie balance">
      <ThemedText type="small" themeColor="textSecondary">
        A day within this margin of your estimated expenditure counts as balanced. The same margin
        says whether a day is on the plan target.
      </ThemedText>
      <TextField
        label="Balance margin"
        unit="kcal"
        value={text}
        onChangeText={(value) => {
          setText(value);
          setSaved(false);
        }}
        error={error}
        keyboardType="number-pad"
      />
      <Button title={saved ? 'Saved' : 'Save margin'} variant="secondary" onPress={save} />
    </Card>
  );
}
