import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { SuggestionAnswer } from '@/db/repositories/factor-answer';
import type { FactorSuggestion } from '@/domain/factor-suggestion';
import { formatKcal } from '@/domain/format';
import { validateActivityFactorInput } from '@/domain/validation';
import { spacing } from '@/theme/tokens';

interface FactorSuggestionCardProps {
  suggestion: FactorSuggestion;
  onAnswer: (answer: SuggestionAnswer) => void;
}

/** A proposed activity factor from what was eaten and how the weight moved. */
export function FactorSuggestionCard({ suggestion, onAnswer }: FactorSuggestionCardProps) {
  const [adjusting, setAdjusting] = useState(false);
  const [text, setText] = useState(suggestion.suggested.toFixed(2));
  const [error, setError] = useState<string | undefined>();

  const saveAdjusted = () => {
    const result = validateActivityFactorInput(text);
    if (!result.ok) {
      setError(result.errors.value);
      return;
    }
    onAnswer({ kind: 'adjust', value: result.value });
  };

  return (
    <Card title="Activity factor suggestion">
      <ThemedText type="small" themeColor="textSecondary">
        Over {suggestion.days} days ({suggestion.completeDays} complete), your weight and intake
        point to about {formatKcal(suggestion.observedKcal)} kcal a day. The estimate is{' '}
        {formatKcal(suggestion.estimatedKcal)} kcal.
        {suggestion.workoutKcal > 0
          ? ` Both include about ${formatKcal(suggestion.workoutKcal)} kcal a day of workouts, which the factor leaves out.`
          : ''}
      </ThemedText>
      <ThemedText>
        Change the factor from {suggestion.current.toFixed(2)} to {suggestion.suggested.toFixed(2)}?
      </ThemedText>

      {adjusting ? (
        <>
          <TextField label="Activity factor" value={text} onChangeText={setText} error={error} />
          <Button title="Save factor" onPress={saveAdjusted} />
          <Button title="Cancel" variant="link" onPress={() => setAdjusting(false)} />
        </>
      ) : (
        <View style={styles.row}>
          <View style={styles.action}>
            <Button
              title="Accept"
              onPress={() => onAnswer({ kind: 'accept', value: suggestion.suggested })}
            />
          </View>
          <View style={styles.action}>
            <Button title="Adjust" variant="secondary" onPress={() => setAdjusting(true)} />
          </View>
          <View style={styles.action}>
            <Button title="Ignore" variant="secondary" onPress={() => onAnswer({ kind: 'ignore' })} />
          </View>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  action: {
    flex: 1,
  },
});
