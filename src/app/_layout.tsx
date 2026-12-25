import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AnimatedSplashOverlay } from '@/components/animated-splash-overlay';
import { ReminderScheduler } from '@/components/reminder-scheduler';
import { DATABASE_NAME, initDatabase } from '@/db/database';
import { ThemeSettingProvider, useThemeSetting } from '@/theme/theme-provider';
import { fontFamily } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fontFamily.heading]: require('../../assets/fonts/SpaceGrotesk-Medium.ttf'),
    [fontFamily.headingBold]: require('../../assets/fonts/SpaceGrotesk-Bold.ttf'),
    [fontFamily.body]: require('../../assets/fonts/Inter-Regular.ttf'),
    [fontFamily.bodyStrong]: require('../../assets/fonts/Inter-Medium.ttf'),
  });
  // The native splash stays up until the fonts are ready. If they fail to load, the app still
  // opens, with the system font.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <AnimatedSplashOverlay />
      <Suspense fallback={null}>
        <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDatabase} useSuspense>
          <ThemeSettingProvider>
            <ReminderScheduler />
            <Navigation />
          </ThemeSettingProvider>
        </SQLiteProvider>
      </Suspense>
    </GestureHandlerRootView>
  );
}

/** The screens, with the navigation colors of the active theme. */
function Navigation() {
  const colors = useTheme();
  const { scheme } = useThemeSetting();
  const base = scheme === 'light' ? DefaultTheme : DarkTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primarySoft,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.primary,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fontFamily.heading },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="first-use" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="profile" options={{ title: 'Profile' }} />
        <Stack.Screen name="measurements/new" options={{ title: 'Log measurements' }} />
        <Stack.Screen name="measurements/[id]" options={{ title: 'Edit measurements' }} />
        <Stack.Screen name="measurements/compare" options={{ title: 'Compare entries' }} />
        <Stack.Screen name="foods/index" options={{ title: 'Foods' }} />
        <Stack.Screen name="foods/new" options={{ title: 'New food' }} />
        <Stack.Screen name="foods/[id]" options={{ title: 'Edit food' }} />
        <Stack.Screen name="recipes/new" options={{ title: 'New recipe' }} />
        <Stack.Screen name="recipes/[id]" options={{ title: 'Edit recipe' }} />
        <Stack.Screen name="plan" options={{ title: 'Meal plan' }} />
        <Stack.Screen name="meals/new" options={{ title: 'Log meal' }} />
        <Stack.Screen name="meals/[id]" options={{ title: 'Edit meal' }} />
        <Stack.Screen name="water" options={{ title: 'Water' }} />
        <Stack.Screen name="saved-meals/index" options={{ title: 'Saved meals' }} />
        <Stack.Screen name="saved-meals/new" options={{ title: 'New saved meal' }} />
        <Stack.Screen name="saved-meals/[id]" options={{ title: 'Edit saved meal' }} />
        <Stack.Screen name="meal-types" options={{ title: 'Meal types' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="progress" options={{ title: 'Progress' }} />
        <Stack.Screen name="habit-categories" options={{ title: 'Categories' }} />
        <Stack.Screen name="habit/new" options={{ title: 'New habit' }} />
        <Stack.Screen name="habit/[id]/index" options={{ title: 'Habit' }} />
        <Stack.Screen name="habit/[id]/edit" options={{ title: 'Edit habit' }} />
        <Stack.Screen name="workout/new" options={{ title: 'New workout' }} />
        <Stack.Screen name="workout/[id]" options={{ title: 'Edit workout' }} />
        <Stack.Screen name="stretching/new" options={{ title: 'New routine' }} />
        <Stack.Screen name="stretching/[id]" options={{ title: 'Edit routine' }} />
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
