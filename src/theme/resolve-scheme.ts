export type ThemeSetting = 'light' | 'dark' | 'system';
export type Scheme = 'light' | 'dark';

/**
 * The colors to use: the chosen ones, or the phone's when the choice is "system". A phone that
 * does not say which it uses gets the dark theme, the app's own.
 */
export function resolveScheme(setting: ThemeSetting, system: string | null | undefined): Scheme {
  if (setting !== 'system') return setting;
  return system === 'light' ? 'light' : 'dark';
}
