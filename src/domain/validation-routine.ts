import { CATEGORY_COLORS, isCategoryIcon } from './category-options';
import { isValidIsoDate, isValidTime } from './dates';
import type { CardioMode, Effort, IsoDate, TimeOfDay, WorkoutType } from './types';
import type { FieldErrors, Validation } from './validation';
import { integerInRange, numberInRange } from './validation';

/*
 * Form checks for workouts, workout logs, habits and habit categories. Same rules as
 * validation.ts: plausibility checks on the raw text of the fields, with messages that are UI text.
 */

const RANGE = {
  duration: [1, 1440],
  distance: [0.1, 1000],
  activeKcal: [1, 10000],
} as const;

const MAX_NAME = 60;
const MAX_CATEGORY_NAME = 40;
const MAX_NOTE = 300;
const MAX_TEXT = 500;

function checkName(text: string, max: number): { name: string; error: string | null } {
  const name = text.trim();
  if (name === '') return { name, error: 'Name is required' };
  if (name.length > max) return { name, error: `Name: use at most ${max} characters` };
  return { name, error: null };
}

/** An optional text: empty becomes null, and a long one is an error. */
function optionalText(text: string, max: number, label: string): { value: string | null; error: string | null } {
  const value = text.trim();
  if (value.length > max) return { value: null, error: `${label}: use at most ${max} characters` };
  return { value: value === '' ? null : value, error: null };
}

// ---- Workout ----

export interface WorkoutFormInput {
  name: string;
  type: WorkoutType | null;
  cardioMode: CardioMode | null;
  note: string;
}

export interface WorkoutValues {
  name: string;
  type: WorkoutType;
  /** Set only for cardio. */
  cardioMode: CardioMode | null;
  note: string | null;
}

export type WorkoutField = keyof WorkoutFormInput;

export function validateWorkoutInput(input: WorkoutFormInput): Validation<WorkoutValues, WorkoutField> {
  const errors: FieldErrors<WorkoutField> = {};

  const { name, error: nameError } = checkName(input.name, MAX_NAME);
  if (nameError) errors.name = nameError;
  if (input.type === null) errors.type = 'Choose one';
  if (input.type === 'cardio' && input.cardioMode === null) errors.cardioMode = 'Choose one';
  const note = optionalText(input.note, MAX_NOTE, 'Note');
  if (note.error) errors.note = note.error;

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name,
      type: input.type!,
      cardioMode: input.type === 'cardio' ? input.cardioMode : null,
      note: note.value,
    },
  };
}

// ---- Workout log ----

export interface WorkoutLogFormInput {
  date: string;
  duration: string;
  /** Only read for cardio. Empty means not recorded. */
  distance: string;
  note: string;
  /** Empty means not reported. */
  activeKcal: string;
  effort: Effort | null;
}

export interface WorkoutLogValues {
  date: IsoDate;
  durationMin: number;
  distanceKm: number | null;
  note: string | null;
  activeKcal: number | null;
  effort: Effort | null;
}

export type WorkoutLogField = keyof WorkoutLogFormInput;

export function validateWorkoutLogInput(
  input: WorkoutLogFormInput,
  workoutType: WorkoutType,
  today: IsoDate,
): Validation<WorkoutLogValues, WorkoutLogField> {
  const errors: FieldErrors<WorkoutLogField> = {};

  if (!isValidIsoDate(input.date)) errors.date = 'Date: choose a valid date';
  else if (input.date > today) errors.date = 'Date cannot be in the future';

  const duration = integerInRange(input.duration, RANGE.duration, 'Duration (min)');
  if (typeof duration === 'string') errors.duration = duration;

  let distanceKm: number | null = null;
  if (workoutType === 'cardio' && input.distance.trim() !== '') {
    const distance = numberInRange(input.distance, RANGE.distance, 'Distance (km)');
    if (typeof distance === 'string') errors.distance = distance;
    else distanceKm = distance;
  }

  let activeKcal: number | null = null;
  if (input.activeKcal.trim() !== '') {
    const kcal = integerInRange(input.activeKcal, RANGE.activeKcal, 'Active calories');
    if (typeof kcal === 'string') errors.activeKcal = kcal;
    else activeKcal = kcal;
  }

  const note = optionalText(input.note, MAX_NOTE, 'Note');
  if (note.error) errors.note = note.error;

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      date: input.date,
      durationMin: duration as number,
      distanceKm,
      note: note.value,
      activeKcal,
      effort: input.effort,
    },
  };
}

// ---- Stretching ----

export interface StretchRoutineFormInput {
  name: string;
  note: string;
}

export interface StretchRoutineValues {
  name: string;
  note: string | null;
}

export type StretchRoutineField = keyof StretchRoutineFormInput;

export function validateStretchRoutineInput(
  input: StretchRoutineFormInput,
): Validation<StretchRoutineValues, StretchRoutineField> {
  const errors: FieldErrors<StretchRoutineField> = {};

  const { name, error: nameError } = checkName(input.name, MAX_NAME);
  if (nameError) errors.name = nameError;
  const note = optionalText(input.note, MAX_NOTE, 'Note');
  if (note.error) errors.note = note.error;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, note: note.value } };
}

export interface StretchLogFormInput {
  date: string;
  /** Empty means not recorded. */
  duration: string;
  note: string;
}

export interface StretchLogValues {
  date: IsoDate;
  durationMin: number | null;
  note: string | null;
}

export type StretchLogField = keyof StretchLogFormInput;

export function validateStretchLogInput(
  input: StretchLogFormInput,
  today: IsoDate,
): Validation<StretchLogValues, StretchLogField> {
  const errors: FieldErrors<StretchLogField> = {};

  if (!isValidIsoDate(input.date)) errors.date = 'Date: choose a valid date';
  else if (input.date > today) errors.date = 'Date cannot be in the future';

  let durationMin: number | null = null;
  if (input.duration.trim() !== '') {
    const duration = integerInRange(input.duration, RANGE.duration, 'Duration (min)');
    if (typeof duration === 'string') errors.duration = duration;
    else durationMin = duration;
  }

  const note = optionalText(input.note, MAX_NOTE, 'Note');
  if (note.error) errors.note = note.error;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { date: input.date, durationMin, note: note.value } };
}

// ---- Habit ----

export interface HabitFormInput {
  name: string;
  categoryId: string | null;
  description: string;
  why: string;
  reminderOn: boolean;
  /** HH:MM. Only read when the reminder is on. */
  reminderTime: string;
  /** 0 for Sunday to 6 for Saturday. Only read when the reminder is on. */
  reminderDays: readonly number[];
}

export interface HabitValues {
  name: string;
  categoryId: string;
  description: string | null;
  why: string | null;
  reminder: { time: TimeOfDay; days: number[] } | null;
}

export type HabitField =
  | 'name'
  | 'categoryId'
  | 'description'
  | 'why'
  | 'reminderTime'
  | 'reminderDays';

export function validateHabitInput(input: HabitFormInput): Validation<HabitValues, HabitField> {
  const errors: FieldErrors<HabitField> = {};

  const { name, error: nameError } = checkName(input.name, MAX_NAME);
  if (nameError) errors.name = nameError;
  if (input.categoryId === null) errors.categoryId = 'Choose a category';
  const description = optionalText(input.description, MAX_TEXT, 'Description');
  if (description.error) errors.description = description.error;
  const why = optionalText(input.why, MAX_TEXT, 'Why?');
  if (why.error) errors.why = why.error;

  let reminder: HabitValues['reminder'] = null;
  if (input.reminderOn) {
    const days = [...new Set(input.reminderDays)].sort((a, b) => a - b);
    if (!isValidTime(input.reminderTime)) errors.reminderTime = 'Time: choose a valid time';
    if (days.length === 0 || days.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
      errors.reminderDays = 'Choose at least one day';
    }
    reminder = { time: input.reminderTime, days };
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name,
      categoryId: input.categoryId!,
      description: description.value,
      why: why.value,
      reminder,
    },
  };
}

/** The comment on a marked day. Empty clears it. */
export function validateHabitComment(text: string): Validation<string | null, 'comment'> {
  const comment = optionalText(text, MAX_TEXT, 'Comment');
  if (comment.error) return { ok: false, errors: { comment: comment.error } };
  return { ok: true, value: comment.value };
}

// ---- Habit category ----

export interface CategoryFormInput {
  name: string;
  color: string | null;
  icon: string | null;
}

export interface CategoryValues {
  name: string;
  color: string;
  icon: string | null;
}

export type CategoryField = keyof CategoryFormInput;

/** `otherNames` are the names of the other categories, to refuse a repeat. */
export function validateCategoryInput(
  input: CategoryFormInput,
  otherNames: readonly string[],
): Validation<CategoryValues, CategoryField> {
  const errors: FieldErrors<CategoryField> = {};

  const { name, error: nameError } = checkName(input.name, MAX_CATEGORY_NAME);
  if (nameError) errors.name = nameError;
  else if (otherNames.some((other) => other.trim().toLowerCase() === name.toLowerCase())) {
    errors.name = 'A category with this name already exists';
  }

  if (input.color === null || !CATEGORY_COLORS.includes(input.color)) errors.color = 'Choose a color';
  if (input.icon !== null && !isCategoryIcon(input.icon)) {
    errors.icon = 'Choose an icon from the list';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, color: input.color!, icon: input.icon } };
}
