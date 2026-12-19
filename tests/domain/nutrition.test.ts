import {
  foodNutrition,
  itemNutrition,
  itemsNutrition,
  scaleNutrition,
  snapshotFromFood,
  sumNutrition,
  ZERO_NUTRITION,
} from '@/domain/nutrition';
import { restampItem } from '@/domain/restamp';

import { food, mealItem } from '../support/diet-factory';

describe('scaleNutrition', () => {
  it('scales values given for the base quantity', () => {
    const rice = food('rice', { kcal: 130, protein: 2.5, carbohydrate: 28, fat: 0.3, fiber: 0.4 });

    const result = scaleNutrition(rice, 100, 150);

    expect(result.kcal).toBeCloseTo(195);
    expect(result.protein).toBeCloseTo(3.75);
    expect(result.carbohydrate).toBeCloseTo(42);
    expect(result.fat).toBeCloseTo(0.45);
    expect(result.fiber).toBeCloseTo(0.6);
  });

  it('follows a base quantity other than 100', () => {
    const yogurt = food('yogurt', { baseQuantity: 170, kcal: 120 });

    expect(scaleNutrition(yogurt, 170, 85).kcal).toBeCloseTo(60);
  });

  it('keeps fiber unknown when it is not given', () => {
    expect(scaleNutrition(food('a'), 100, 50).fiber).toBeNull();
  });
});

describe('sumNutrition', () => {
  it('is zero with nothing to add', () => {
    expect(sumNutrition([])).toEqual(ZERO_NUTRITION);
  });

  it('adds every field', () => {
    const total = sumNutrition([
      { kcal: 100, protein: 5, carbohydrate: 10, fat: 2, fiber: 1 },
      { kcal: 50, protein: 1, carbohydrate: 8, fat: 0.5, fiber: null },
    ]);

    expect(total).toEqual({ kcal: 150, protein: 6, carbohydrate: 18, fat: 2.5, fiber: 1 });
  });

  it('leaves fiber null only when no amount has it', () => {
    const none = sumNutrition([food('a'), food('b')]);
    const some = sumNutrition([food('a'), food('b', { fiber: 2 })]);

    expect(none.fiber).toBeNull();
    expect(some.fiber).toBe(2);
  });
});

describe('foodNutrition', () => {
  it('uses the current values of the food', () => {
    expect(foodNutrition(food('a', { kcal: 300 }), 50).kcal).toBeCloseTo(150);
  });
});

describe('itemNutrition and itemsNutrition', () => {
  it('uses the values copied when the item was logged, not the food now', () => {
    const before = food('oats', { kcal: 380 });
    const item = mealItem('i1', before, 40);

    expect(itemNutrition(item).kcal).toBeCloseTo(152);
  });

  it('totals a meal', () => {
    const bread = food('bread', { kcal: 250, protein: 8, carbohydrate: 50, fat: 3 });
    const cheese = food('cheese', { kcal: 350, protein: 25, carbohydrate: 2, fat: 28 });

    const total = itemsNutrition([mealItem('i1', bread, 50), mealItem('i2', cheese, 30)]);

    expect(total.kcal).toBeCloseTo(230);
    expect(total.protein).toBeCloseTo(11.5);
    expect(total.fat).toBeCloseTo(9.9);
  });
});

describe('snapshotFromFood and restampItem', () => {
  it('copies the base quantity and the nutrition of a food', () => {
    const snack = food('snack', { baseQuantity: 30, kcal: 140, fiber: 1.5 });

    expect(snapshotFromFood(snack)).toEqual({
      baseQuantity: 30,
      kcal: 140,
      protein: 10,
      carbohydrate: 20,
      fat: 5,
      fiber: 1.5,
    });
  });

  it('takes the nutrition of an item again and keeps what was logged', () => {
    const old = food('rice', { kcal: 130 });
    const item = mealItem('i1', old, 200);
    const edited = food('rice', { kcal: 150, baseQuantity: 50 });

    const result = restampItem(item, edited);

    expect(result).toMatchObject({
      id: 'i1',
      mealId: 'meal-1',
      foodId: 'rice',
      quantity: 200,
      baseQuantity: 50,
      kcal: 150,
    });
    expect(itemNutrition(result).kcal).toBeCloseTo(600);
  });
});
