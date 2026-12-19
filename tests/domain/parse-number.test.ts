import { parseDecimal } from '@/domain/parse-number';

describe('parseDecimal', () => {
  it('accepts a dot or a comma as the decimal separator', () => {
    expect(parseDecimal('75.6')).toBe(75.6);
    expect(parseDecimal('75,6')).toBe(75.6);
    expect(parseDecimal('80')).toBe(80);
    expect(parseDecimal('  38,0 ')).toBe(38);
  });

  it('rejects empty, negative and malformed input', () => {
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('-5')).toBeNull();
    expect(parseDecimal('7,5,1')).toBeNull();
    expect(parseDecimal('75.')).toBeNull();
    expect(parseDecimal('1e3')).toBeNull();
  });
});
