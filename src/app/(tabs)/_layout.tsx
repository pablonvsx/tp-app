import { Redirect, Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { useFirstUseGate } from '@/db/use-first-use-gate';
import { fontFamily } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

type TabIconProps = { color: ColorValue; size: number };

// Material Symbols names (Android only app).
const icon = (android: NonNullable<Exclude<SymbolViewProps['name'], string>['android']>) => {
  const TabIcon = ({ color, size }: TabIconProps) => (
    <SymbolView name={{ android }} tintColor={color} size={size} />
  );
  return TabIcon;
};

export default function TabsLayout() {
  const gate = useFirstUseGate();
  const colors = useTheme();
  if (gate === 'loading') return null;
  if (gate === 'needed') return <Redirect href="/first-use" />;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fontFamily.heading },
        tabBarLabelStyle: { fontFamily: fontFamily.body },
        headerShadowVisible: false,
        // Gives the fields more room while typing.
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: colors.primarySoft,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('today') }} />
      <Tabs.Screen name="diet" options={{ title: 'Diet', tabBarIcon: icon('restaurant') }} />
      <Tabs.Screen
        name="workouts"
        options={{ title: 'Workouts', tabBarIcon: icon('fitness_center') }}
      />
      <Tabs.Screen name="habits" options={{ title: 'Habits', tabBarIcon: icon('checklist') }} />
      <Tabs.Screen name="body" options={{ title: 'Body', tabBarIcon: icon('monitor_weight') }} />
    </Tabs>
  );
}
