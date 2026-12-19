import {
  validateMarginInput,
  validateActivityFactorInput,
  validateMeasurementInput,
  validateProfileInput,
  type MeasurementFormInput,
  type ProfileFormInput,
} from '@/domain/validation';

const TODAY = '2026-12-16';

const profileInput: ProfileFormInput = {
  name: ' Alex ',
  sex: 'male',
  birthDate: '1996-12-16',
  height: '175',
  weight: '80,5',
  dailyActivityLevel: 'seated',
  goal: 'maintain',
};

const measurementInput: MeasurementFormInput = {
  date: '2026-12-14',
  weight: '76,4',
  circumferences: { neck: '38', abdomen: '85,5', waist: '' },
  bodyFatReported: '',
  bodyFatSource: null,
};

describe('validateProfileInput', () => {
  it('parses a valid form, trimming the name and accepting commas', () => {
    const result = validateProfileInput(profileInput, TODAY, { requireWeight: true });

    expect(result).toEqual({
      ok: true,
      value: {
        name: 'Alex',
        sex: 'male',
        birthDate: '1996-12-16',
        heightCm: 175,
        weight: 80.5,
        dailyActivityLevel: 'seated',
        goal: 'maintain',
      },
    });
  });

  it('does not require or return the weight on the profile screen', () => {
    const result = validateProfileInput({ ...profileInput, weight: '' }, TODAY, {
      requireWeight: false,
    });

    expect(result).toMatchObject({ ok: true, value: { weight: null } });
  });

  it('reports every invalid field at once', () => {
    const result = validateProfileInput(
      {
        ...profileInput,
        name: '  ',
        sex: null,
        birthDate: '2027-01-01',
        height: '17',
        weight: 'abc',
        dailyActivityLevel: null,
        goal: null,
      },
      TODAY,
      { requireWeight: true },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual([
        'birthDate',
        'dailyActivityLevel',
        'goal',
        'height',
        'name',
        'sex',
        'weight',
      ]);
    }
  });

  it('rejects an impossible age and an invalid date', () => {
    const tooOld = validateProfileInput({ ...profileInput, birthDate: '1890-01-01' }, TODAY, {
      requireWeight: false,
    });
    const invalid = validateProfileInput({ ...profileInput, birthDate: '2026-02-30' }, TODAY, {
      requireWeight: false,
    });
    const child = validateProfileInput({ ...profileInput, birthDate: '2020-01-01' }, TODAY, {
      requireWeight: false,
    });

    for (const result of [tooOld, invalid, child]) {
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.birthDate).toBeDefined();
    }
  });
});

describe('validateMeasurementInput', () => {
  it('parses weight and the filled tape measurements, leaving blanks as null', () => {
    const result = validateMeasurementInput(measurementInput, TODAY);

    expect(result).toMatchObject({
      ok: true,
      value: {
        date: '2026-12-14',
        weight: 76.4,
        bodyFatReported: null,
        bodyFatSource: null,
      },
    });
    if (result.ok) {
      expect(result.value.circumferences.neck).toBe(38);
      expect(result.value.circumferences.abdomen).toBe(85.5);
      expect(result.value.circumferences.waist).toBeNull();
      expect(result.value.circumferences.calfLeft).toBeNull();
    }
  });

  it('requires a weight and rejects dates in the future', () => {
    const result = validateMeasurementInput(
      { ...measurementInput, weight: '', date: '2026-12-17' },
      TODAY,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['date', 'weight']);
  });

  it('flags only the tape measurement that is out of range', () => {
    const result = validateMeasurementInput(
      { ...measurementInput, circumferences: { neck: '3', hip: '99' } },
      TODAY,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual(['neck']);
  });

  it('keeps a reported body fat with its source', () => {
    const result = validateMeasurementInput(
      { ...measurementInput, bodyFatReported: '18,5', bodyFatSource: 'bioimpedance' },
      TODAY,
    );

    expect(result).toMatchObject({
      ok: true,
      value: { bodyFatReported: 18.5, bodyFatSource: 'bioimpedance' },
    });
  });

  it('requires a source for a reported value and drops a source without a value', () => {
    const withoutSource = validateMeasurementInput(
      { ...measurementInput, bodyFatReported: '18', bodyFatSource: null },
      TODAY,
    );
    const withoutValue = validateMeasurementInput(
      { ...measurementInput, bodyFatReported: '', bodyFatSource: 'skinfolds' },
      TODAY,
    );

    expect(withoutSource.ok).toBe(false);
    if (!withoutSource.ok) expect(withoutSource.errors.bodyFatSource).toBeDefined();
    expect(withoutValue).toMatchObject({ ok: true, value: { bodyFatSource: null } });
  });
});

describe('validateActivityFactorInput', () => {
  it('accepts a plausible factor and rounds to two decimals', () => {
    expect(validateActivityFactorInput('1,555')).toEqual({ ok: true, value: 1.56 });
    expect(validateActivityFactorInput('1.4')).toEqual({ ok: true, value: 1.4 });
  });

  it('rejects values outside 1.0 to 2.5 and non-numbers', () => {
    expect(validateActivityFactorInput('0.9').ok).toBe(false);
    expect(validateActivityFactorInput('3').ok).toBe(false);
    expect(validateActivityFactorInput('abc').ok).toBe(false);
  });
});

describe('validateMarginInput', () => {
  it('accepts a whole number from 0 to 1,000', () => {
    expect(validateMarginInput('100')).toEqual({ ok: true, value: 100 });
    expect(validateMarginInput('0')).toEqual({ ok: true, value: 0 });
    expect(validateMarginInput('1000')).toEqual({ ok: true, value: 1000 });
  });

  it('rejects other values', () => {
    for (const text of ['', '-5', '12.5', '1001', 'abc']) {
      expect(validateMarginInput(text).ok).toBe(false);
    }
  });
});
