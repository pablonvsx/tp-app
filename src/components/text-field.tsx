import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { fontFamily, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface TextFieldProps {
  label: string;
  /** Leaves out the label row, to line the input up with a button. The label is still read aloud. */
  hideLabel?: boolean;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  /** Shown after the input, for example "kg" or "cm". */
  unit?: string;
  /** Shown on the label row, for example "before 38.0". */
  hint?: string;
  /** Instruction revealed by tapping "How to measure". */
  help?: string;
  /** A drawing shown with the instruction. */
  helpFigure?: React.ReactNode;
  keyboardType?: KeyboardTypeOptions;
  placeholder?: string;
  /** A taller field that wraps long text, for comments and notes. */
  multiline?: boolean;
}

export function TextField({
  label,
  hideLabel = false,
  value,
  onChangeText,
  error,
  unit,
  hint,
  help,
  helpFigure,
  keyboardType = 'decimal-pad',
  placeholder,
  multiline = false,
}: TextFieldProps) {
  const theme = useTheme();
  const [helpVisible, setHelpVisible] = useState(false);

  return (
    <View style={styles.field}>
      {hideLabel ? null : (
        <View style={styles.labelRow}>
          <ThemedText type="small">{label}</ThemedText>
          {hint ? (
            <ThemedText type="small" themeColor="textSecondary">
              {hint}
            </ThemedText>
          ) : null}
        </View>
      )}
      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: theme.surfaceRaised,
            borderColor: error ? theme.accent : theme.border,
          },
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline ? styles.multiline : null, { color: theme.text }]}
        />
        {unit ? (
          <ThemedText type="small" themeColor="textSecondary">
            {unit}
          </ThemedText>
        ) : null}
      </View>
      {error ? (
        <ThemedText type="small" themeColor="accentSoft">
          {error}
        </ThemedText>
      ) : null}
      {help ? (
        <>
          <Pressable accessibilityRole="button" onPress={() => setHelpVisible((visible) => !visible)}>
            <ThemedText type="small" themeColor="primarySoft">
              {helpVisible ? 'Hide instructions' : 'How to measure'}
            </ThemedText>
          </Pressable>
          {helpVisible ? (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                {help}
              </ThemedText>
              {helpFigure}
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.one,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.three,
    gap: spacing.two,
  },
  input: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 16,
    paddingVertical: spacing.two,
  },
  multiline: {
    minHeight: 96,
  },
});
