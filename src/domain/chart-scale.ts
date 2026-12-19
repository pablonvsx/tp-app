/*
 * The arithmetic of the charts: value ranges, scales, SVG paths and the reduction of long
 * histories to a number of points a phone can draw. The components only render the results.
 */

export interface Range {
  min: number;
  max: number;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * The range that fits the values, with `padding` as a fraction of the span added at each end.
 * With `includeZero` the range starts or ends at zero, and zero is not padded.
 */
export function valueRange(
  values: readonly number[],
  options: { includeZero?: boolean; padding?: number } = {},
): Range {
  const { includeZero = false, padding = 0 } = options;
  if (values.length === 0) return { min: 0, max: 1 };

  let min = Math.min(...values);
  let max = Math.max(...values);
  if (includeZero) {
    min = Math.min(0, min);
    max = Math.max(0, max);
  }
  if (min === max) return includeZero && min === 0 ? { min: 0, max: 1 } : { min: min - 1, max: max + 1 };

  const extra = (max - min) * padding;
  return {
    min: includeZero && min === 0 ? 0 : min - extra,
    max: includeZero && max === 0 ? 0 : max + extra,
  };
}

/** Maps a value of the domain to a position from `from` to `to`. */
export function linearScale(domain: Range, from: number, to: number): (value: number) => number {
  const span = domain.max - domain.min;
  return (value) => (span === 0 ? (from + to) / 2 : from + ((value - domain.min) / span) * (to - from));
}

const round = (value: number) => Math.round(value * 10) / 10;

/** An SVG path through the points. A null breaks the line, so gaps are not bridged. */
export function linePath(points: readonly (Point | null)[]): string {
  const parts: string[] = [];
  let pen: 'M' | 'L' = 'M';
  for (const point of points) {
    if (point === null) {
      pen = 'M';
      continue;
    }
    parts.push(`${pen}${round(point.x)},${round(point.y)}`);
    pen = 'L';
  }
  return parts.join(' ');
}

/** At most `max` consecutive groups, their sizes differing by one at most. */
export function groupInto<T>(items: readonly T[], max: number): T[][] {
  const count = Math.min(items.length, Math.max(1, max));
  return Array.from({ length: count }, (_, index) =>
    items.slice(
      Math.floor((index * items.length) / count),
      Math.floor(((index + 1) * items.length) / count),
    ),
  );
}

const average = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

/** Points averaged in groups, when there are more than `max` of them. */
export function averagePoints(points: readonly Point[], max: number): Point[] {
  if (points.length <= max) return [...points];
  return groupInto(points, max).map((group) => ({
    x: average(group.map((point) => point.x)),
    y: average(group.map((point) => point.y)),
  }));
}

/**
 * Values averaged in groups, when there are more than `max` of them. A group with no value
 * stays null, and empty positions do not pull an average down.
 */
export function averageValues(values: readonly (number | null)[], max: number): (number | null)[] {
  if (values.length <= max) return [...values];
  return groupInto(values, max).map((group) => {
    const known = group.filter((value): value is number => value !== null);
    return known.length === 0 ? null : average(known);
  });
}
