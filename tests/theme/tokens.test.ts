import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { categoryColorKeys, darkColors, fontFamily } from '@/theme/tokens';

describe('font family tokens', () => {
  it('name one file per family and weight of docs/design-tokens.md', () => {
    expect(fontFamily).toEqual({
      heading: 'SpaceGrotesk-Medium',
      headingBold: 'SpaceGrotesk-Bold',
      body: 'Inter-Regular',
      bodyStrong: 'Inter-Medium',
    });
  });

  it('has each file in assets/fonts, with its license', () => {
    for (const name of Object.values(fontFamily)) {
      expect(existsSync(join(__dirname, '../../assets/fonts', `${name}.ttf`))).toBe(true);
    }
    for (const family of ['Inter', 'SpaceGrotesk']) {
      expect(existsSync(join(__dirname, '../../assets/fonts', `OFL-${family}.txt`))).toBe(true);
    }
  });
});

describe('dark color tokens', () => {
  it('match docs/design-tokens.md', () => {
    expect(darkColors).toMatchObject({
      background: '#0B0D17',
      surface: '#12162A',
      surfaceRaised: '#1A1F3A',
      border: '#2A3055',
      text: '#E8EAF6',
      textSecondary: '#A3A9C9',
      primary: '#6D4AFF',
      primarySoft: '#A38BFF',
      accent: '#C81E3C',
      accentSoft: '#FF5A6E',
      done: '#34D399',
      notDone: '#F87171',
      neutral: '#8A90A8',
      deficit: '#4C8DFF',
      surplus: '#FB923C',
      attention: '#FACC15',
    });
  });

  it('has the ten category colors, all distinct', () => {
    const values = categoryColorKeys.map((key) => darkColors[key]);

    expect(values).toHaveLength(10);
    expect(new Set(values).size).toBe(10);
  });

  it('keeps data and habit-marking colors out of the category colors', () => {
    const reserved = [darkColors.done, darkColors.notDone, darkColors.neutral];

    for (const key of categoryColorKeys) {
      expect(reserved).not.toContain(darkColors[key]);
    }
  });
});
