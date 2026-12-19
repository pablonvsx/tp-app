import { CATEGORY_COLORS, CATEGORY_ICONS, isCategoryIcon } from '@/domain/category-options';
import { darkColors } from '@/theme/tokens';

describe('category options', () => {
  it('has ten distinct colors that are all theme tokens', () => {
    expect(CATEGORY_COLORS).toHaveLength(10);
    expect(new Set(CATEGORY_COLORS).size).toBe(10);
    for (const color of CATEGORY_COLORS) expect(darkColors).toHaveProperty(color);
  });

  it('keeps the colors of habit marking out of the categories', () => {
    const reserved = [darkColors.done, darkColors.notDone, darkColors.neutral];

    for (const color of CATEGORY_COLORS) {
      expect(reserved).not.toContain(darkColors[color as keyof typeof darkColors]);
    }
  });

  it('has a short list of distinct icons', () => {
    expect(CATEGORY_ICONS).toHaveLength(22);
    expect(new Set(CATEGORY_ICONS).size).toBe(22);
  });

  it('tells whether a stored name is one of the icons', () => {
    expect(isCategoryIcon('favorite')).toBe(true);
    expect(isCategoryIcon('rocket_launch')).toBe(false);
    expect(isCategoryIcon('')).toBe(false);
    expect(isCategoryIcon(null)).toBe(false);
  });
});
