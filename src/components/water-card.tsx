import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ProgressBar } from '@/components/progress-bar';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { formatMl } from '@/domain/format';
import { validateWaterAmount } from '@/domain/validation-diet';
import { QUICK_WATER_AMOUNTS, waterProgress } from '@/domain/water';
import { spacing } from '@/theme/tokens';

interface WaterCardProps {
  totalMl: number;
  /** The plan's daily target, or null when no plan is in effect. */
  targetMl: number | null;
  /** False when the day has nothing to undo. */
  canUndo: boolean;
  onAdd: (ml: number) => void;
  onUndo: () => void;
  /**
   * Opens the history. Left out on the history screen itself, which has the full form, so the
   * custom amount field is left out with it.
   */
  onOpenHistory?: () => void;
}

/** The day's water: total against the target, quick buttons, custom amount and undo. */
export function WaterCard({ totalMl, targetMl, canUndo, onAdd, onUndo, onOpenHistory }: WaterCardProps) {
  const progress = waterProgress(totalMl, targetMl);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | undefined>();

  const changeAmount = (text: string) => {
    setAmount(text);
    setError(undefined);
  };

  const addAmount = () => {
    const result = validateWaterAmount(amount);
    if (!result.ok) {
      setError(result.errors.ml);
      return;
    }
    // Cleared first, which also disables "Add" against a second tap.
    changeAmount('');
    onAdd(result.value);
  };

  return (
    <Card title="Water">
      <View style={styles.summary}>
        <ThemedText type="subtitle">
          {progress && targetMl !== null
            ? `${formatMl(totalMl)} of ${formatMl(targetMl)} ml`
            : `${formatMl(totalMl)} ml`}
        </ThemedText>
        {progress ? (
          <ThemedText themeColor="textSecondary">
            {progress.reached ? 'Target reached' : `${formatMl(progress.remainingMl)} left`}
          </ThemedText>
        ) : null}
      </View>
      {progress ? <ProgressBar fraction={progress.fraction} /> : null}

      <View style={styles.row}>
        {QUICK_WATER_AMOUNTS.map((ml) => (
          <View key={ml} style={styles.button}>
            <Button title={`+${ml} ml`} onPress={() => onAdd(ml)} />
          </View>
        ))}
      </View>

      {onOpenHistory ? (
        <View style={[styles.row, styles.amountRow]}>
          <View style={styles.button}>
            <TextField
              label="Custom amount"
              hideLabel
              placeholder="Custom amount"
              unit="ml"
              value={amount}
              onChangeText={changeAmount}
              error={error}
              keyboardType="number-pad"
            />
          </View>
          <Button title="Add" disabled={amount.trim() === ''} onPress={addAmount} />
        </View>
      ) : null}

      <View style={styles.row}>
        <View style={styles.button}>
          <Button title="Undo" variant="secondary" disabled={!canUndo} onPress={onUndo} />
        </View>
        {onOpenHistory ? (
          <View style={styles.button}>
            <Button title="History" variant="secondary" onPress={onOpenHistory} />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  // The button keeps its height when an error shows under the field.
  amountRow: {
    alignItems: 'flex-start',
  },
  button: {
    flex: 1,
  },
});
