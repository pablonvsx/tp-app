/**
 * Color tokens from docs/design-tokens.md ("Midnight Crimson"), in a dark and a light set.
 * Never hardcode colors in screens: read these through useTheme().
 */

export const darkColors = {
  background: '#0B0D17',
  surface: '#12162A',
  surfaceRaised: '#1A1F3A',
  border: '#2A3055',
  text: '#E8EAF6',
  textSecondary: '#A3A9C9',
  primary: '#6D4AFF',
  primarySoft: '#A38BFF',
  // Brand accent only (logo, rare highlights). Never used on data.
  accent: '#C81E3C',
  accentSoft: '#FF5A6E',
  // Text on filled primary and accent elements.
  onPrimary: '#FFFFFF',

  // Data colors: same meaning on every screen.
  done: '#34D399',
  notDone: '#F87171',
  neutral: '#8A90A8',
  deficit: '#4C8DFF',
  surplus: '#FB923C',
  attention: '#FACC15',

  // Habit category colors. Green, red and gray are reserved for habit marking.
  categoryViolet: '#A38BFF',
  categorySky: '#5BC0FF',
  categoryAmber: '#FFB547',
  categoryPink: '#F472B6',
  categoryCyan: '#22D3EE',
  categoryOrchid: '#D876F0',
  categorySand: '#E0DBAE',
  categoryClay: '#C08259',
  categoryRose: '#D590A5',
  categoryGold: '#D8CD64',

  // The dim layer behind a pop-up.
  scrim: 'rgba(11, 13, 23, 0.85)',
} as const;

export type ThemeColors = { [K in keyof typeof darkColors]: string };
export type ThemeColor = keyof ThemeColors;

export const lightColors: ThemeColors = {
  background: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceRaised: '#EDEFF7',
  border: '#D5D9E8',
  text: '#12152B',
  textSecondary: '#4C5273',
  primary: '#5B3FE0',
  primarySoft: '#4B2FD0',
  accent: '#C81E3C',
  accentSoft: '#B3122E',
  onPrimary: '#FFFFFF',

  done: '#047857',
  notDone: '#B91C1C',
  neutral: '#5B6178',
  deficit: '#1D4ED8',
  surplus: '#C2410C',
  attention: '#8A5A00',

  categoryViolet: '#6D3FD9',
  categorySky: '#0369A1',
  categoryAmber: '#96500A',
  categoryPink: '#BE185D',
  categoryCyan: '#0E7490',
  categoryOrchid: '#A21CAF',
  categorySand: '#66622A',
  categoryClay: '#95532B',
  categoryRose: '#984560',
  categoryGold: '#746300',

  scrim: 'rgba(18, 21, 43, 0.45)',
};

export const categoryColorKeys = [
  'categoryViolet',
  'categorySky',
  'categoryAmber',
  'categoryPink',
  'categoryCyan',
  'categoryOrchid',
  'categorySand',
  'categoryClay',
  'categoryRose',
  'categoryGold',
] as const satisfies readonly ThemeColor[];

/**
 * Font families from docs/design-tokens.md: Space Grotesk for headings, Inter for body.
 * Each file holds one weight, so the weight is chosen by the family name, never by fontWeight.
 * The names are the ones the root layout loads the files under.
 */
export const fontFamily = {
  heading: 'SpaceGrotesk-Medium',
  headingBold: 'SpaceGrotesk-Bold',
  body: 'Inter-Regular',
  bodyStrong: 'Inter-Medium',
} as const;

export const radius = {
  small: 12,
  button: 14,
  card: 20,
  full: 999,
} as const;

export const spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;
