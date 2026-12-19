import { createContext, useContext } from 'react';

import { darkColors, type ThemeColors } from './tokens';

/** Filled by ThemeSettingProvider. Outside of it, the dark set. */
export const ThemeColorsContext = createContext<ThemeColors>(darkColors);

/** Active color tokens. */
export function useTheme(): ThemeColors {
  return useContext(ThemeColorsContext);
}
