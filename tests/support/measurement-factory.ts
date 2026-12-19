import type { Measurement } from '@/domain/types';

/** A weight-only measurement on `date`, with any field overridden. Fictional data. */
export function measurement(
  date: string,
  weight: number,
  overrides: Partial<Measurement> = {},
): Measurement {
  return {
    id: `m-${date}-${weight}`,
    date,
    weight,
    neck: null,
    chest: null,
    waist: null,
    abdomen: null,
    hip: null,
    armRight: null,
    armLeft: null,
    forearmRight: null,
    forearmLeft: null,
    thighRight: null,
    thighLeft: null,
    calfRight: null,
    calfLeft: null,
    bodyFatReported: null,
    bodyFatSource: null,
    ...overrides,
  };
}
