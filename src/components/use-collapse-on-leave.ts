import { useNavigation } from 'expo-router';
import { useEffect } from 'react';

/**
 * Calls `collapse` when another tab is opened. A screen pushed on top, such as an edit form,
 * also blurs the tab, but leaves it as the active one.
 */
export function useCollapseOnLeave(tab: string, collapse: () => void) {
  const navigation = useNavigation();

  useEffect(
    () =>
      navigation.addListener('blur', () => {
        const state = navigation.getState();
        if (state && state.routes[state.index].name !== tab) collapse();
      }),
    // `collapse` only calls state setters, so the first one is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [navigation, tab],
  );
}
