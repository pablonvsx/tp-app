import {
  GENERAL_RULES,
  MEASUREMENT_FIELDS,
  MODE_FIELDS,
  modeForMeasurement,
} from '@/domain/measurement-fields';
import { CIRCUMFERENCE_KEYS } from '@/domain/types';

import { measurement } from '../support/measurement-factory';

describe('measurement fields', () => {
  it('lists weight only, basic and full as in the specification', () => {
    expect(MODE_FIELDS.weightOnly).toEqual(['weight']);
    expect(MODE_FIELDS.basic).toEqual(['weight', 'neck', 'chest', 'waist', 'abdomen', 'hip']);
    expect(MODE_FIELDS.full).toHaveLength(14);
    expect(MODE_FIELDS.full.slice(0, 6)).toEqual(MODE_FIELDS.basic);
  });

  it('has a label, a unit and an instruction for every field', () => {
    for (const field of ['weight', ...CIRCUMFERENCE_KEYS] as const) {
      const info = MEASUREMENT_FIELDS[field];
      expect(info.label).not.toBe('');
      expect(info.instruction).not.toBe('');
      expect(info.unit).toBe(field === 'weight' ? 'kg' : 'cm');
    }
    expect(GENERAL_RULES).toMatch(/Measure twice/);
  });
});

describe('modeForMeasurement', () => {
  it('picks the smallest mode that shows every stored value', () => {
    expect(modeForMeasurement(measurement('2026-12-14', 76))).toBe('weightOnly');
    expect(modeForMeasurement(measurement('2026-12-14', 76, { waist: 80 }))).toBe('basic');
    expect(modeForMeasurement(measurement('2026-12-14', 76, { calfLeft: 38 }))).toBe('full');
    expect(modeForMeasurement(measurement('2026-12-14', 76, { waist: 80, armRight: 33 }))).toBe(
      'full',
    );
  });
});
