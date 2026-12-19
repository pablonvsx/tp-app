import { averagePoints, averageValues, groupInto, linearScale, linePath, valueRange } from '@/domain/chart-scale';

describe('valueRange', () => {
  it('fits the values, padding both ends', () => {
    expect(valueRange([10, 20])).toEqual({ min: 10, max: 20 });
    expect(valueRange([10, 20], { padding: 0.1 })).toEqual({ min: 9, max: 21 });
  });

  it('can include zero, which is not padded', () => {
    expect(valueRange([50, 100], { includeZero: true, padding: 0.1 })).toEqual({ min: 0, max: 110 });
    expect(valueRange([-100, -50], { includeZero: true, padding: 0.1 })).toEqual({ min: -110, max: 0 });
    expect(valueRange([-100, 100], { includeZero: true })).toEqual({ min: -100, max: 100 });
  });

  it('gives a usable range when there is nothing or a single value', () => {
    expect(valueRange([])).toEqual({ min: 0, max: 1 });
    expect(valueRange([80])).toEqual({ min: 79, max: 81 });
    expect(valueRange([0], { includeZero: true })).toEqual({ min: 0, max: 1 });
  });
});

describe('linearScale', () => {
  it('maps the domain to positions, also upside down', () => {
    expect(linearScale({ min: 0, max: 10 }, 0, 100)(5)).toBe(50);
    expect(linearScale({ min: 0, max: 10 }, 100, 0)(2)).toBe(80);
  });

  it('puts everything in the middle of an empty domain', () => {
    expect(linearScale({ min: 5, max: 5 }, 0, 100)(5)).toBe(50);
  });
});

describe('linePath', () => {
  it('draws through the points with one decimal', () => {
    expect(linePath([{ x: 0, y: 1.234 }, { x: 10.55, y: 2 }])).toBe('M0,1.2 L10.6,2');
  });

  it('starts again after a gap', () => {
    expect(linePath([{ x: 0, y: 0 }, null, { x: 2, y: 2 }, { x: 3, y: 3 }])).toBe('M0,0 M2,2 L3,3');
  });

  it('is empty without points', () => {
    expect(linePath([])).toBe('');
    expect(linePath([null])).toBe('');
  });
});

describe('groupInto and averagePoints', () => {
  it('splits into at most the given number of groups of similar size', () => {
    expect(groupInto([1, 2, 3, 4, 5], 2)).toEqual([
      [1, 2],
      [3, 4, 5],
    ]);
    expect(groupInto([1, 2], 5)).toEqual([[1], [2]]);
    expect(groupInto([], 3)).toEqual([]);
  });

  it('averages only when there are too many points', () => {
    const points = [0, 1, 2, 3].map((x) => ({ x, y: x * 10 }));

    expect(averagePoints(points, 4)).toEqual(points);
    expect(averagePoints(points, 2)).toEqual([
      { x: 0.5, y: 5 },
      { x: 2.5, y: 25 },
    ]);
  });
});

describe('averageValues', () => {
  it('keeps a short list as it is', () => {
    expect(averageValues([1, null, 3], 3)).toEqual([1, null, 3]);
  });

  it('averages groups, ignoring empty positions', () => {
    expect(averageValues([2, null, null, null, 4, 6], 3)).toEqual([2, null, 5]);
  });
});
