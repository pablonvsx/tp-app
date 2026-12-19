import { useHeaderHeight } from 'expo-router/react-navigation';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface ScreenProps {
  children: React.ReactNode;
  /** Leaves room for the status bar, for screens without a header. */
  insetTop?: boolean;
}

/**
 * A scrolling screen body with the theme background and standard spacing. It shrinks when the
 * keyboard opens, and Android then scrolls to the field being typed in.
 */
export function Screen({ children, insetTop = false }: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Zero on a screen without a header.
  const headerHeight = useHeaderHeight();

  return (
    // Android apps are edge-to-edge, so the window does not resize for the keyboard by itself.
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          insetTop ? { paddingTop: insets.top + spacing.three } : null,
        ]}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: spacing.three,
    paddingBottom: spacing.six,
    gap: spacing.three,
  },
});
