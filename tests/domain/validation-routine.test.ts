import {
  validateCategoryInput,
  validateHabitComment,
  validateHabitInput,
  validateStretchLogInput,
  validateStretchRoutineInput,
  validateWorkoutInput,
  validateWorkoutLogInput,
  type HabitFormInput,
} from '@/domain/validation-routine';

const TODAY = '2026-12-16';

describe('validateWorkoutInput', () => {
  it('accepts a strength workout and trims the name', () => {
    expect(validateWorkoutInput({ name: '  Strength A ', type: 'strength', cardioMode: null, note: '' })).toEqual({
      ok: true,
      value: { name: 'Strength A', type: 'strength', cardioMode: null, note: null },
    });
  });

  it('needs a mode for cardio and drops the mode for other types', () => {
    const noMode = validateWorkoutInput({ name: 'Run', type: 'cardio', cardioMode: null, note: '' });
    const withMode = validateWorkoutInput({ name: 'Run', type: 'cardio', cardioMode: 'running', note: 'Park' });
    const stale = validateWorkoutInput({ name: 'Squat', type: 'strength', cardioMode: 'running', note: '' });

    expect(!noMode.ok && noMode.errors.cardioMode).toBe('Choose one');
    expect(withMode).toEqual({
      ok: true,
      value: { name: 'Run', type: 'cardio', cardioMode: 'running', note: 'Park' },
    });
    expect(stale.ok && stale.value.cardioMode).toBeNull();
  });

  it('requires a name and a type, and limits the note', () => {
    const result = validateWorkoutInput({ name: ' ', type: null, cardioMode: null, note: 'x'.repeat(301) });

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['name', 'note', 'type']);
  });
});

describe('validateWorkoutLogInput', () => {
  const input = {
    date: '2026-12-13',
    duration: '55',
    distance: '',
    note: '',
    activeKcal: '',
    effort: null,
  };

  it('accepts a strength log and ignores the distance field', () => {
    expect(validateWorkoutLogInput({ ...input, distance: 'abc' }, 'strength', TODAY)).toEqual({
      ok: true,
      value: {
        date: '2026-12-13',
        durationMin: 55,
        distanceKm: null,
        note: null,
        activeKcal: null,
        effort: null,
      },
    });
  });

  it('reads the distance of a cardio log, optional and with a comma', () => {
    const withDistance = validateWorkoutLogInput({ ...input, distance: '5,25' }, 'cardio', TODAY);
    const without = validateWorkoutLogInput(input, 'cardio', TODAY);

    expect(withDistance.ok && withDistance.value.distanceKm).toBe(5.25);
    expect(without.ok && without.value.distanceKm).toBeNull();
  });

  it('rejects a distance of zero or text for cardio', () => {
    expect(validateWorkoutLogInput({ ...input, distance: '0' }, 'cardio', TODAY).ok).toBe(false);
    expect(validateWorkoutLogInput({ ...input, distance: 'far' }, 'cardio', TODAY).ok).toBe(false);
  });

  it('needs a whole duration and a date that is not in the future', () => {
    const result = validateWorkoutLogInput({ ...input, date: '2026-12-17', duration: '12.5' }, 'strength', TODAY);

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['date', 'duration']);
    expect(validateWorkoutLogInput({ ...input, duration: '0' }, 'strength', TODAY).ok).toBe(false);
    expect(validateWorkoutLogInput({ ...input, date: '2026-01-05' }, 'strength', TODAY).ok).toBe(true);
  });
});

describe('validateHabitInput', () => {
  const input: HabitFormInput = {
    name: 'Read 20 pages',
    categoryId: 'study',
    description: 'Any book',
    why: '  To learn more  ',
    reminderOn: false,
    reminderTime: '',
    reminderDays: [],
  };

  it('accepts a habit without a reminder', () => {
    expect(validateHabitInput(input)).toEqual({
      ok: true,
      value: {
        name: 'Read 20 pages',
        categoryId: 'study',
        description: 'Any book',
        why: 'To learn more',
        reminder: null,
      },
    });
  });

  it('turns empty texts into null', () => {
    const result = validateHabitInput({ ...input, description: '', why: ' ' });

    expect(result.ok && [result.value.description, result.value.why]).toEqual([null, null]);
  });

  it('keeps a reminder with its days in order, without repeats', () => {
    const result = validateHabitInput({ ...input, reminderOn: true, reminderTime: '07:30', reminderDays: [5, 1, 1, 3] });

    expect(result.ok && result.value.reminder).toEqual({ time: '07:30', days: [1, 3, 5] });
  });

  it('ignores the reminder fields while it is off', () => {
    const result = validateHabitInput({ ...input, reminderTime: 'nonsense', reminderDays: [9] });

    expect(result.ok && result.value.reminder).toBeNull();
  });

  it('needs a valid time and at least one day for a reminder', () => {
    const result = validateHabitInput({ ...input, reminderOn: true, reminderTime: '25:00', reminderDays: [] });

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['reminderDays', 'reminderTime']);
    expect(validateHabitInput({ ...input, reminderOn: true, reminderTime: '07:30', reminderDays: [7] }).ok).toBe(false);
  });

  it('requires a name and a category, and limits long texts', () => {
    const result = validateHabitInput({
      ...input,
      name: '',
      categoryId: null,
      description: 'x'.repeat(501),
      why: 'y'.repeat(501),
    });

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['categoryId', 'description', 'name', 'why']);
  });
});

describe('validateHabitComment', () => {
  it('trims the comment and clears an empty one', () => {
    expect(validateHabitComment('  Felt great ')).toEqual({ ok: true, value: 'Felt great' });
    expect(validateHabitComment('   ')).toEqual({ ok: true, value: null });
  });

  it('limits the length', () => {
    expect(validateHabitComment('x'.repeat(501)).ok).toBe(false);
  });
});

describe('validateCategoryInput', () => {
  it('accepts a category with a color and an optional icon', () => {
    expect(validateCategoryInput({ name: ' Health ', color: 'categorySky', icon: 'favorite' }, ['Study'])).toEqual({
      ok: true,
      value: { name: 'Health', color: 'categorySky', icon: 'favorite' },
    });
    expect(validateCategoryInput({ name: 'Home', color: 'categoryGold', icon: null }, []).ok).toBe(true);
  });

  it('refuses the name of another category, ignoring case', () => {
    const result = validateCategoryInput({ name: 'study', color: 'categorySky', icon: null }, ['Health', 'Study']);

    expect(!result.ok && result.errors.name).toBe('A category with this name already exists');
  });

  it('refuses colors outside the ten and the colors of habit marking', () => {
    expect(validateCategoryInput({ name: 'A', color: null, icon: null }, []).ok).toBe(false);
    expect(validateCategoryInput({ name: 'A', color: 'done', icon: null }, []).ok).toBe(false);
    expect(validateCategoryInput({ name: 'A', color: '#34D399', icon: null }, []).ok).toBe(false);
  });

  it('refuses an icon that is not in the list', () => {
    const result = validateCategoryInput({ name: 'A', color: 'categorySky', icon: 'rocket_launch' }, []);

    expect(!result.ok && result.errors.icon).toBe('Choose an icon from the list');
  });

  it('limits the length of the name', () => {
    expect(validateCategoryInput({ name: 'x'.repeat(41), color: 'categorySky', icon: null }, []).ok).toBe(false);
  });
});

describe('validateWorkoutLogInput, calories and effort', () => {
  const input = { date: '2026-12-13', duration: '55', distance: '', note: '' };

  it('accepts reported calories and an effort', () => {
    const result = validateWorkoutLogInput(
      { ...input, activeKcal: '310', effort: 'vigorous' },
      'strength',
      TODAY,
    );

    expect(result).toMatchObject({ ok: true, value: { activeKcal: 310, effort: 'vigorous' } });
  });

  it('refuses calories that are not a whole number in range', () => {
    for (const activeKcal of ['0', '12.5', 'many', '20000']) {
      const result = validateWorkoutLogInput({ ...input, activeKcal, effort: null }, 'strength', TODAY);
      expect(!result.ok && result.errors.activeKcal).toBeDefined();
    }
  });
});

describe('validateStretchRoutineInput', () => {
  it('trims the name and requires it', () => {
    expect(validateStretchRoutineInput({ name: ' Morning ', note: '' })).toEqual({
      ok: true,
      value: { name: 'Morning', note: null },
    });
    const empty = validateStretchRoutineInput({ name: ' ', note: '' });
    expect(!empty.ok && empty.errors.name).toBe('Name is required');
  });
});

describe('validateStretchLogInput', () => {
  const input = { date: '2026-12-13', duration: '', note: '' };

  it('accepts a log without a duration', () => {
    expect(validateStretchLogInput(input, TODAY)).toEqual({
      ok: true,
      value: { date: '2026-12-13', durationMin: null, note: null },
    });
  });

  it('checks a typed duration and refuses a future date', () => {
    const result = validateStretchLogInput({ ...input, duration: '0', date: '2027-01-01' }, TODAY);

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['date', 'duration']);
  });
});
