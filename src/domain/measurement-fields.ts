import type { CircumferenceKey, Measurement } from './types';

export type MeasurementField = 'weight' | CircumferenceKey;
export type MeasurementMode = 'weightOnly' | 'basic' | 'full';

export interface FieldInfo {
  label: string;
  unit: 'kg' | 'cm';
  instruction: string;
}

export const GENERAL_RULES =
  'Measure in the morning, fasting and after urinating, with the tape on the skin, without squeezing. ' +
  'Measure twice and, if the difference is more than 1 cm, take a third and use the average of the two closest. ' +
  'Arms, forearms, thighs and calves are measured on both sides.';

const ARM = 'Relaxed and not flexed, midway between the top of the shoulder and the tip of the elbow.';
const FOREARM =
  'At the thickest part, with the arm hanging slightly away from the body and the palm facing forward.';
const THIGH =
  'At the midpoint between the groin and the knee, with weight on the other leg and the measured leg slightly forward, lightly bent.';
const CALF = 'Seated, moving the tape until the largest circumference is found.';

export const MEASUREMENT_FIELDS: Record<MeasurementField, FieldInfo> = {
  weight: {
    label: 'Weight',
    unit: 'kg',
    instruction: 'Same scale, on a firm floor, with little clothing.',
  },
  neck: {
    label: 'Neck',
    unit: 'cm',
    instruction:
      "Just below the Adam's apple, with the tape perpendicular to the neck, looking straight ahead.",
  },
  chest: {
    label: 'Chest',
    unit: 'cm',
    instruction:
      'At nipple level, passing across the back by the lower tip of the shoulder blades, without inflating or emptying the chest fully.',
  },
  waist: {
    label: 'Waist',
    unit: 'cm',
    instruction: 'At the narrowest part of the torso, at the end of a normal exhalation.',
  },
  abdomen: {
    label: 'Abdomen',
    unit: 'cm',
    instruction:
      'At navel level, with the tape parallel to the floor, belly relaxed, while breathing out.',
  },
  hip: {
    label: 'Hip',
    unit: 'cm',
    instruction: 'Feet together, at the most prominent point of the buttocks.',
  },
  armRight: { label: 'Arm (right)', unit: 'cm', instruction: ARM },
  armLeft: { label: 'Arm (left)', unit: 'cm', instruction: ARM },
  forearmRight: { label: 'Forearm (right)', unit: 'cm', instruction: FOREARM },
  forearmLeft: { label: 'Forearm (left)', unit: 'cm', instruction: FOREARM },
  thighRight: { label: 'Thigh (right)', unit: 'cm', instruction: THIGH },
  thighLeft: { label: 'Thigh (left)', unit: 'cm', instruction: THIGH },
  calfRight: { label: 'Calf (right)', unit: 'cm', instruction: CALF },
  calfLeft: { label: 'Calf (left)', unit: 'cm', instruction: CALF },
};

const BASIC_FIELDS: readonly MeasurementField[] = ['weight', 'neck', 'chest', 'waist', 'abdomen', 'hip'];

/** Fields shown for each way of logging, in screen order. */
export const MODE_FIELDS: Record<MeasurementMode, readonly MeasurementField[]> = {
  weightOnly: ['weight'],
  basic: BASIC_FIELDS,
  full: [
    ...BASIC_FIELDS,
    'armRight',
    'armLeft',
    'forearmRight',
    'forearmLeft',
    'thighRight',
    'thighLeft',
    'calfRight',
    'calfLeft',
  ],
};

/** The smallest mode that shows every value an existing entry has, used when editing. */
export function modeForMeasurement(measurement: Measurement): MeasurementMode {
  const has = (field: MeasurementField) => measurement[field] !== null;
  const beyondBasic = MODE_FIELDS.full.filter((field) => !BASIC_FIELDS.includes(field));
  if (beyondBasic.some(has)) return 'full';
  if (BASIC_FIELDS.some((field) => field !== 'weight' && has(field))) return 'basic';
  return 'weightOnly';
}
