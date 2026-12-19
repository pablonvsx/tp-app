import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ProgressBar } from '@/components/progress-bar';
import { ThemedText } from '@/components/themed-text';
import { formatMl } from '@/domain/format';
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
  /** Opens the history. Left out on the history screen itself. */
  onOpenHistory?: () => void;
}

/** The day's water: total against the target, quick buttons and undo. */
export function WaterCard({ totalMl, targetMl, canUndo, onAdd, onUndo, onOpenHistory }: WaterCardProps) {
  const progress = waterProgress(totalMl, targetMl);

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

      <View style={styles.buttons}>
        {QUICK_WATER_AMOUNTS.map((ml) => (
          <View key={ml} style={styles.button}>
            <Button title={`+${ml} ml`} onPress={() => onAdd(ml)} />
          </View>
        ))}
        <View style={styles.button}>
          <Button title="Undo" variant="secondary" disabled={!canUndo} onPress={onUndo} />
        </View>
      </View>
      {onOpenHistory ? <Button title="Log an amount or see history" variant="link" onPress={onOpenHistory} /> : null}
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
  buttons: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  button: {
    flex: 1,
  },
});
