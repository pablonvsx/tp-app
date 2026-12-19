import { canBeIngredient, recipeNutrition } from '@/domain/recipe';

import { food } from '../support/diet-factory';

describe('recipeNutrition', () => {
  const flour = food('flour', { kcal: 360, protein: 10, carbohydrate: 76, fat: 1, fiber: 3 });
  const egg = food('egg', { kcal: 150, protein: 13, carbohydrate: 1, fat: 10 });

  it('gives the values for the base quantity from the whole preparation', () => {
    // 200 g flour + 100 g egg = 870 kcal in a 250 g cake, base 100 g.
    const result = recipeNutrition(
      [
        { food: flour, quantity: 200 },
        { food: egg, quantity: 100 },
      ],
      250,
      100,
    );

    expect(result!.kcal).toBeCloseTo(348);
    expect(result!.protein).toBeCloseTo(13.2);
    expect(result!.carbohydrate).toBeCloseTo(61.2);
    expect(result!.fat).toBeCloseTo(4.8);
    expect(result!.fiber).toBeCloseTo(2.4);
  });

  it('gives the whole preparation when the base equals the yield', () => {
    const result = recipeNutrition([{ food: egg, quantity: 100 }], 100, 100);

    expect(result!.kcal).toBeCloseTo(150);
  });

  it('handles a base quantity that is not 100', () => {
    const result = recipeNutrition([{ food: egg, quantity: 100 }], 100, 50);

    expect(result!.kcal).toBeCloseTo(75);
  });

  it('is null when the yield or the base quantity is not positive', () => {
    expect(recipeNutrition([{ food: egg, quantity: 100 }], 0, 100)).toBeNull();
    expect(recipeNutrition([{ food: egg, quantity: 100 }], 100, 0)).toBeNull();
  });
});

describe('canBeIngredient', () => {
  it('allows foods and not recipes', () => {
    expect(canBeIngredient(food('a'))).toBe(true);
    expect(canBeIngredient(food('b', { type: 'recipe' }))).toBe(false);
  });
});
