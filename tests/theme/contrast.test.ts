import { resolveScheme } from '@/theme/resolve-scheme';
import { categoryColorKeys, darkColors, lightColors, type ThemeColor, type ThemeColors } from '@/theme/tokens';

/** Relative luminance of a #RRGGBB color, as WCAG defines it. */
function luminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const DATA: readonly ThemeColor[] = ['done', 'notDone', 'neutral', 'deficit', 'surplus', 'attention'];
const ON_SURFACE: readonly ThemeColor[] = [
  'text',
  'textSecondary',
  'primarySoft',
  'accentSoft',
  ...DATA,
  ...categoryColorKeys,
];

describe.each<[string, ThemeColors]>([
  ['dark', darkColors],
  ['light', lightColors],
])('%s theme contrast', (_name, colors) => {
  it('is readable on cards: at least 4.5 to 1', () => {
    const low = ON_SURFACE.filter((token) => contrast(colors[token], colors.surface) < 4.5);

    expect(low).toEqual([]);
  });

  it('is readable on filled elements', () => {
    expect(contrast(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(4.5);
    // A chosen habit mark or calendar day has the page color on top of a data color.
    const low = DATA.filter((token) => contrast(colors.background, colors[token]) < 4.5);
    expect(low).toEqual([]);
  });

  it('keeps data and habit-marking colors out of the category colors', () => {
    const reserved = [colors.done, colors.notDone, colors.neutral];

    for (const key of categoryColorKeys) expect(reserved).not.toContain(colors[key]);
  });
});

describe('resolveScheme', () => {
  it('uses the chosen theme whatever the phone says', () => {
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
  });

  it('follows the phone for "system", falling back to dark', () => {
    expect(resolveScheme('system', 'light')).toBe('light');
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', null)).toBe('dark');
    expect(resolveScheme('system', 'unspecified')).toBe('dark');
  });
});
