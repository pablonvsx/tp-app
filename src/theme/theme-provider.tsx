import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';

import { getSettings, setTheme } from '@/db/repositories/settings-repository';
import { useDbContext } from '@/db/use-db-context';
import { resolveScheme, type Scheme, type ThemeSetting } from './resolve-scheme';
import { darkColors, lightColors } from './tokens';
import { ThemeColorsContext } from './use-theme';

interface ThemeSettingValue {
  setting: ThemeSetting;
  scheme: Scheme;
  choose: (setting: ThemeSetting) => Promise<void>;
  /** Reads the choice again, after an import may have changed it. */
  refresh: () => void;
}

const ThemeSettingContext = createContext<ThemeSettingValue | null>(null);

export function useThemeSetting(): ThemeSettingValue {
  const value = useContext(ThemeSettingContext);
  if (!value) throw new Error('useThemeSetting needs ThemeSettingProvider');
  return value;
}

/** Reads the theme chosen in Settings and gives its colors to the app. Needs the database. */
export function ThemeSettingProvider({ children }: { children: React.ReactNode }) {
  const ctx = useDbContext();
  const system = useColorScheme();
  const [setting, setSetting] = useState<ThemeSetting | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    getSettings(ctx.db)
      .then((settings) => {
        if (active) setSetting(settings.theme);
      })
      .catch(() => {
        if (active) setSetting('dark');
      });
    return () => {
      active = false;
    };
  }, [ctx, version]);

  // The system dialogs and date pickers follow the same choice.
  useEffect(() => {
    if (setting === null) return;
    Appearance.setColorScheme(setting === 'system' ? 'unspecified' : setting);
  }, [setting]);

  const choose = useCallback(
    async (next: ThemeSetting) => {
      await setTheme(ctx, next);
      setSetting(next);
    },
    [ctx],
  );
  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  // Nothing is drawn until the choice is known, so the app never flashes the wrong colors.
  if (setting === null) return null;

  const scheme = resolveScheme(setting, system);
  return (
    <ThemeSettingContext.Provider value={{ setting, scheme, choose, refresh }}>
      <ThemeColorsContext.Provider value={scheme === 'light' ? lightColors : darkColors}>
        {children}
      </ThemeColorsContext.Provider>
    </ThemeSettingContext.Provider>
  );
}
