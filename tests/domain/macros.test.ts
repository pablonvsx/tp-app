import {
  exceedsKcal,
  fitMacros,
  limitMacroInput,
  macrosKcal,
  maxMacroGrams,
} from '@/domain/macros';

const grams = { protein: 150, carbohydrate: 240, fat: 70 };

describe('macrosKcal', () => {
  it('uses 4, 4 and 9 kcal per gram', () => {
    expect(macrosKcal(grams)).toBe(2190);
  });
});

describe('maxMacroGrams', () => {
  it('fills what the other two leave free, in whole grams', () => {
    expect(maxMacroGrams(2200, 'protein', grams)).toBe(152);
    expect(maxMacroGrams(2200, 'fat', grams)).toBe(71);
  });

  it('stays between zero and the macro limit', () => {
    expect(maxMacroGrams(1000, 'protein', grams)).toBe(0);
    expect(maxMacroGrams(10000, 'protein', grams)).toBe(1000);
  });
});

describe('limitMacroInput', () => {
  it('cuts a value above the maximum', () => {
    expect(limitMacroInput('15', '900', 152)).toBe('152');
    expect(limitMacroInput('', '900', 152)).toBe('152');
  });

  it('keeps values that fit, and text that is not a number yet', () => {
    expect(limitMacroInput('15', '150', 152)).toBe('150');
    expect(limitMacroInput('15', '15,', 152)).toBe('15,');
    expect(limitMacroInput('15', '', 152)).toBe('');
  });

  it('allows lowering a value that is already above the maximum, but not raising it', () => {
    expect(limitMacroInput('150', '140', 50)).toBe('140');
    expect(limitMacroInput('150', '160', 50)).toBe('150');
  });
});

describe('fitMacros', () => {
  it('leaves macros that fit', () => {
    expect(fitMacros(2200, grams)).toBe(grams);
  });

  it('lowers all three in proportion until they fit', () => {
    const fitted = fitMacros(1095, grams);

    expect(fitted).toEqual({ protein: 75, carbohydrate: 120, fat: 35 });
    expect(exceedsKcal(1095, fitted)).toBe(false);
  });
});
