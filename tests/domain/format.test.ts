import { formatDuration, formatKcal, formatMl, formatNumber, formatNutrition, formatSigned } from '@/domain/format';

describe('formatNumber', () => {
  it('uses a fixed number of decimals', () => {
    expect(formatNumber(16.938)).toBe('16.9');
    expect(formatNumber(76, 1)).toBe('76.0');
    expect(formatNumber(1.4, 2)).toBe('1.40');
  });
});

describe('formatSigned', () => {
  it('shows the sign of a change', () => {
    expect(formatSigned(0.8)).toBe('+0.8');
    expect(formatSigned(-1.2)).toBe('-1.2');
  });

  it('shows zero without a sign, including values that round to zero', () => {
    expect(formatSigned(0)).toBe('0.0');
    expect(formatSigned(-0.04)).toBe('0.0');
  });
});

describe('formatKcal', () => {
  it('rounds to whole kcal with a thousands separator', () => {
    expect(formatKcal(2570.66)).toBe('2,571');
    expect(formatKcal(950)).toBe('950');
  });
});

describe('formatNutrition', () => {
  it('shows whole kcal and macros with one decimal', () => {
    expect(
      formatNutrition({ kcal: 130.4, protein: 2.5, carbohydrate: 28, fat: 0.31, fiber: null }),
    ).toBe('130 kcal · P 2.5 · C 28.0 · F 0.3');
  });

  it('uses a thousands separator for large energy values', () => {
    expect(
      formatNutrition({ kcal: 2200, protein: 150, carbohydrate: 240, fat: 70, fiber: 30 }),
    ).toBe('2,200 kcal · P 150.0 · C 240.0 · F 70.0');
  });
});

describe('formatMl', () => {
  it('rounds to whole ml with a thousands separator', () => {
    expect(formatMl(250)).toBe('250');
    expect(formatMl(2500)).toBe('2,500');
    expect(formatMl(1249.6)).toBe('1,250');
  });
});

describe('formatDuration', () => {
  it('writes minutes, and hours from 60 on', () => {
    expect(formatDuration(0)).toBe('0 min');
    expect(formatDuration(55)).toBe('55 min');
    expect(formatDuration(120)).toBe('2 h');
    expect(formatDuration(320)).toBe('5 h 20 min');
  });
});
