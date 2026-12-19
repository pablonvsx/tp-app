import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface LogModalProps {
  title: string;
  /** Called by the back button and by a tap outside the pop-up. */
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * A pop-up over the screen, for short forms such as logging a workout or commenting a day.
 * Render it only while it is open: its fields start over each time it appears.
 */
export function LogModal({ title, onClose, children }: LogModalProps) {
  const theme = useTheme();

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {/* The padding for the keyboard would replace the container's own, so they are apart. */}
      <KeyboardAvoidingView behavior="padding" style={styles.avoider}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }]}
        />
        <View pointerEvents="box-none" style={styles.container}>
          <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <ThemedText type="subtitle">{title}</ThemedText>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  avoider: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.three,
  },
  sheet: {
    maxHeight: '85%',
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.three,
    gap: spacing.three,
  },
  content: {
    gap: spacing.three,
  },
});
