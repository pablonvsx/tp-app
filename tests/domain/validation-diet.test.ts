import {
  validateFoodInput,
  validateItemQuantity,
  validateMealInput,
  planKcalBudget,
  validatePlanInput,
  validatePlanItems,
  validateMealTypeName,
  validateRecipeInput,
  validateSavedMealInput,
  validateWaterAmount,
  validateWaterInput,
  type FoodFormInput,
  type MealFormInput,
  type RecipeFormInput,
} from '@/domain/validation-diet';

const TODAY = '2026-12-16';

const foodInput = (overrides: Partial<FoodFormInput> = {}): FoodFormInput => ({
  name: 'Cooked rice',
  unit: 'g',
  baseQuantity: '100',
  kcal: '130',
  protein: '2,5',
  carbohydrate: '28',
  fat: '0.3',
  fiber: '',
  favorite: false,
  ...overrides,
});

describe('validateFoodInput', () => {
  it('accepts a food and parses numbers with a comma or a dot', () => {
    const result = validateFoodInput(foodInput({ fiber: '0,4' }));

    expect(result).toEqual({
      ok: true,
      value: {
        name: 'Cooked rice',
        unit: 'g',
        baseQuantity: 100,
        kcal: 130,
        protein: 2.5,
        carbohydrate: 28,
        fat: 0.3,
        fiber: 0.4,
        favorite: false,
      },
    });
  });

  it('keeps fiber empty as unknown', () => {
    const result = validateFoodInput(foodInput());

    expect(result.ok && result.value.fiber).toBeNull();
  });

  it('trims the name and requires one', () => {
    const trimmed = validateFoodInput(foodInput({ name: '  Rice  ' }));
    const empty = validateFoodInput(foodInput({ name: '   ' }));

    expect(trimmed.ok && trimmed.value.name).toBe('Rice');
    expect(!empty.ok && empty.errors.name).toBe('Name is required');
  });

  it('requires a unit and numbers for the required fields', () => {
    const result = validateFoodInput(foodInput({ unit: null, kcal: '', protein: 'abc' }));

    expect(result.ok).toBe(false);
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['kcal', 'protein', 'unit']);
  });

  it('rejects a base quantity of zero and negative-looking input', () => {
    expect(validateFoodInput(foodInput({ baseQuantity: '0' })).ok).toBe(false);
    expect(validateFoodInput(foodInput({ kcal: '-5' })).ok).toBe(false);
  });

  it('rejects macros that weigh more than the food in grams, but not in ml', () => {
    const heavy = { baseQuantity: '100', protein: '50', carbohydrate: '40', fat: '30' };

    const grams = validateFoodInput(foodInput({ unit: 'g', ...heavy }));
    const ml = validateFoodInput(foodInput({ unit: 'ml', ...heavy }));

    expect(!grams.ok && grams.errors.baseQuantity).toMatch(/more than the base quantity/);
    expect(ml.ok).toBe(true);
  });
});

const recipeInput = (overrides: Partial<RecipeFormInput> = {}): RecipeFormInput => ({
  name: 'Carrot cake',
  unit: 'g',
  baseQuantity: '100',
  yieldQuantity: '800',
  ingredients: [
    { foodId: 'flour', quantity: '300' },
    { foodId: 'egg', quantity: '150' },
  ],
  favorite: false,
  ...overrides,
});

describe('validateRecipeInput', () => {
  it('accepts a recipe', () => {
    const result = validateRecipeInput(recipeInput());

    expect(result).toEqual({
      ok: true,
      value: {
        name: 'Carrot cake',
        unit: 'g',
        baseQuantity: 100,
        yieldQuantity: 800,
        ingredients: [
          { foodId: 'flour', quantity: 300 },
          { foodId: 'egg', quantity: 150 },
        ],
        favorite: false,
      },
    });
  });

  it('requires at least one ingredient', () => {
    const result = validateRecipeInput(recipeInput({ ingredients: [] }));

    expect(!result.ok && result.errors.ingredients).toBe('Add at least one ingredient');
  });

  it('reports the position of a bad ingredient quantity and of a repeated one', () => {
    const result = validateRecipeInput(
      recipeInput({
        ingredients: [
          { foodId: 'flour', quantity: '300' },
          { foodId: 'egg', quantity: 'x' },
          { foodId: 'flour', quantity: '50' },
        ],
      }),
    );

    expect(!result.ok && result.errors['ingredient:1']).toMatch(/Quantity/);
    expect(!result.ok && result.errors['ingredient:2']).toBe('This item is already in the list');
    expect(!result.ok && result.errors['ingredient:0']).toBeUndefined();
  });

  it('needs a positive yield', () => {
    expect(validateRecipeInput(recipeInput({ yieldQuantity: '0' })).ok).toBe(false);
    expect(validateRecipeInput(recipeInput({ yieldQuantity: '' })).ok).toBe(false);
  });
});

describe('validatePlanInput', () => {
  const valid = { kcal: '2200', protein: '150', carbohydrate: '240', fat: '70', waterMl: '2500' };

  it('accepts a plan', () => {
    expect(validatePlanInput(valid)).toEqual({
      ok: true,
      value: { kcal: 2200, protein: 150, carbohydrate: 240, fat: 70, waterMl: 2500 },
    });
  });

  it('rejects out-of-range values and a fractional water target', () => {
    const result = validatePlanInput({ ...valid, kcal: '100', waterMl: '2500.5' });

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['kcal', 'waterMl']);
  });

  it('rejects macros above the calories', () => {
    const result = validatePlanInput({ ...valid, kcal: '2000' });

    expect(!result.ok && result.errors.kcal).toBe('Calories: the macros add up to 2190 kcal');
  });

  it('takes the calories from the macros when they are blank', () => {
    const result = validatePlanInput({ ...valid, kcal: '', protein: '150.1' });

    expect(result.ok && result.value.kcal).toBe(2191);
  });

  it('reports only the macro when the calories are blank and one is missing', () => {
    const result = validatePlanInput({ ...valid, kcal: '', fat: '' });

    expect(!result.ok && Object.keys(result.errors)).toEqual(['fat']);
  });
});

describe('planKcalBudget', () => {
  it('is null until the calories are in range', () => {
    expect(planKcalBudget('220')).toBeNull();
    expect(planKcalBudget('')).toBeNull();
    expect(planKcalBudget('2200')).toBe(2200);
  });
});

describe('validateItemQuantity', () => {
  it('accepts a positive quantity and rejects zero or text', () => {
    expect(validateItemQuantity('150')).toEqual({ ok: true, value: 150 });
    expect(validateItemQuantity('0').ok).toBe(false);
    expect(validateItemQuantity('abc').ok).toBe(false);
  });
});

const mealInput = (overrides: Partial<MealFormInput> = {}): MealFormInput => ({
  mealTypeId: 'lunch',
  date: '2026-12-16',
  time: '12:30',
  note: '',
  quality: null,
  items: [{ foodId: 'rice', quantity: '150' }],
  ...overrides,
});

describe('validateMealInput', () => {
  it('accepts a meal and turns an empty note into null', () => {
    const result = validateMealInput(mealInput({ quality: 'good', note: '  ' }), TODAY);

    expect(result).toEqual({
      ok: true,
      value: {
        mealTypeId: 'lunch',
        date: '2026-12-16',
        time: '12:30',
        note: null,
        quality: 'good',
        items: [{ foodId: 'rice', quantity: 150 }],
      },
    });
  });

  it('requires a type, a valid time, at least one item and a date that is not in the future', () => {
    const result = validateMealInput(
      mealInput({ mealTypeId: null, time: '25:00', date: '2026-12-17', items: [] }),
      TODAY,
    );

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual([
      'date',
      'items',
      'mealTypeId',
      'time',
    ]);
  });

  it('accepts a past date', () => {
    expect(validateMealInput(mealInput({ date: '2026-01-05' }), TODAY).ok).toBe(true);
  });

  it('limits the length of the note', () => {
    const result = validateMealInput(mealInput({ note: 'x'.repeat(301) }), TODAY);

    expect(!result.ok && result.errors.note).toMatch(/at most 300/);
  });

  it('reports a bad item quantity by position', () => {
    const result = validateMealInput(
      mealInput({
        items: [
          { foodId: 'rice', quantity: '150' },
          { foodId: 'beans', quantity: '' },
        ],
      }),
      TODAY,
    );

    expect(!result.ok && result.errors['item:1']).toMatch(/Quantity/);
  });
});

describe('validateWaterInput', () => {
  it('accepts a whole number of ml', () => {
    expect(validateWaterInput({ date: '2026-12-16', time: '09:15', ml: '300' }, TODAY)).toEqual({
      ok: true,
      value: { date: '2026-12-16', time: '09:15', ml: 300 },
    });
  });

  it('rejects bad amounts, times and future dates', () => {
    const result = validateWaterInput({ date: '2026-12-17', time: '9:15', ml: '2.5' }, TODAY);

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['date', 'ml', 'time']);
    expect(validateWaterInput({ date: TODAY, time: '09:15', ml: '5001' }, TODAY).ok).toBe(false);
    expect(validateWaterInput({ date: TODAY, time: '09:15', ml: '5' }, TODAY).ok).toBe(false);
  });
});

describe('validateWaterAmount', () => {
  it('accepts a whole number of ml within the range', () => {
    expect(validateWaterAmount('350')).toEqual({ ok: true, value: 350 });
    expect(validateWaterAmount('10').ok).toBe(true);
    expect(validateWaterAmount('5000').ok).toBe(true);
  });

  it('rejects empty, fractional and out of range amounts', () => {
    for (const text of ['', '2.5', '5', '6000']) {
      expect(validateWaterAmount(text).ok).toBe(false);
    }
  });
});

describe('validatePlanItems', () => {
  it('accepts reference items and parses the quantities', () => {
    expect(
      validatePlanItems([
        { mealTypeId: 'breakfast', foodId: 'oats', quantity: '40' },
        { mealTypeId: 'lunch', foodId: 'rice', quantity: '150,5' },
      ]),
    ).toEqual({
      ok: true,
      value: [
        { mealTypeId: 'breakfast', foodId: 'oats', quantity: 40 },
        { mealTypeId: 'lunch', foodId: 'rice', quantity: 150.5 },
      ],
    });
  });

  it('accepts no items', () => {
    expect(validatePlanItems([])).toEqual({ ok: true, value: [] });
  });

  it('reports a bad quantity by position', () => {
    const result = validatePlanItems([
      { mealTypeId: 'breakfast', foodId: 'oats', quantity: '40' },
      { mealTypeId: 'breakfast', foodId: 'milk', quantity: '' },
    ]);

    expect(!result.ok && Object.keys(result.errors)).toEqual(['item:1']);
  });

  it('rejects the same food twice in a meal type, but not in different ones', () => {
    const twice = validatePlanItems([
      { mealTypeId: 'lunch', foodId: 'rice', quantity: '100' },
      { mealTypeId: 'lunch', foodId: 'rice', quantity: '50' },
    ]);
    const different = validatePlanItems([
      { mealTypeId: 'lunch', foodId: 'rice', quantity: '100' },
      { mealTypeId: 'dinner', foodId: 'rice', quantity: '50' },
    ]);

    expect(!twice.ok && twice.errors['item:1']).toBe('This item is already in the list');
    expect(different.ok).toBe(true);
  });
});

describe('validateSavedMealInput', () => {
  const input = {
    name: ' Usual breakfast ',
    items: [
      { foodId: 'oats', quantity: '40' },
      { foodId: 'milk', quantity: '200' },
    ],
  };

  it('accepts a saved meal and trims the name', () => {
    expect(validateSavedMealInput(input)).toEqual({
      ok: true,
      value: {
        name: 'Usual breakfast',
        items: [
          { foodId: 'oats', quantity: 40 },
          { foodId: 'milk', quantity: 200 },
        ],
      },
    });
  });

  it('requires a name and at least one item', () => {
    const result = validateSavedMealInput({ name: ' ', items: [] });

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['items', 'name']);
  });

  it('reports a bad or repeated item by position', () => {
    const result = validateSavedMealInput({
      name: 'Snack',
      items: [
        { foodId: 'oats', quantity: '40' },
        { foodId: 'oats', quantity: '10' },
        { foodId: 'milk', quantity: 'x' },
      ],
    });

    expect(!result.ok && result.errors['item:1']).toBe('This item is already in the list');
    expect(!result.ok && result.errors['item:2']).toMatch(/Quantity/);
  });
});

describe('validateMealTypeName', () => {
  it('accepts a new name and trims it', () => {
    expect(validateMealTypeName('  Pre-workout ', ['Lunch', 'Dinner'])).toEqual({
      ok: true,
      value: 'Pre-workout',
    });
  });

  it('requires a name of reasonable length', () => {
    expect(validateMealTypeName('   ', []).ok).toBe(false);
    expect(validateMealTypeName('x'.repeat(41), []).ok).toBe(false);
    expect(validateMealTypeName('x'.repeat(40), []).ok).toBe(true);
  });

  it('refuses the name of another type, ignoring case', () => {
    const result = validateMealTypeName('lunch', ['Breakfast', 'Lunch']);

    expect(!result.ok && result.errors.name).toBe('A meal type with this name already exists');
  });
});
