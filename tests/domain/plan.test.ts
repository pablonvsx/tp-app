import { planItemsForMealType, planItemsNutrition, planInEffect, remainingForDay } from '@/domain/plan';
import type { PlanItem } from '@/domain/types';

import { food, plan } from '../support/diet-factory';

describe('planInEffect', () => {
  const plans = [plan('b', '2026-11-01'), plan('a', '2026-10-01'), plan('c', '2026-12-10')];

  it('picks the latest plan that started on or before the date', () => {
    expect(planInEffect(plans, '2026-12-16')?.id).toBe('c');
    expect(planInEffect(plans, '2026-12-10')?.id).toBe('c');
    expect(planInEffect(plans, '2026-12-09')?.id).toBe('b');
    expect(planInEffect(plans, '2026-10-01')?.id).toBe('a');
  });

  it('is null before the first plan and with no plans', () => {
    expect(planInEffect(plans, '2026-09-30')).toBeNull();
    expect(planInEffect([], '2026-12-16')).toBeNull();
  });
});

describe('remainingForDay', () => {
  it('subtracts what was eaten and goes negative over the target', () => {
    const target = plan('p', '2026-12-01', { kcal: 2200, protein: 150, carbohydrate: 240, fat: 70 });

    expect(
      remainingForDay(target, { kcal: 1460, protein: 82, carbohydrate: 160, fat: 48, fiber: null }),
    ).toEqual({ kcal: 740, protein: 68, carbohydrate: 80, fat: 22 });
    expect(
      remainingForDay(target, { kcal: 2300, protein: 150, carbohydrate: 240, fat: 70, fiber: null })
        .kcal,
    ).toBe(-100);
  });
});

describe('plan reference items', () => {
  const items: PlanItem[] = [
    { id: '1', planId: 'p', mealTypeId: 'breakfast', foodId: 'oats', quantity: 40 },
    { id: '2', planId: 'p', mealTypeId: 'breakfast', foodId: 'milk', quantity: 200 },
    { id: '3', planId: 'p', mealTypeId: 'lunch', foodId: 'rice', quantity: 150 },
  ];

  it('filters by meal type', () => {
    expect(planItemsForMealType(items, 'breakfast').map((item) => item.id)).toEqual(['1', '2']);
    expect(planItemsForMealType(items, 'dinner')).toEqual([]);
  });

  it('totals the nutrition and skips foods that are missing', () => {
    const foods = new Map([
      ['oats', food('oats', { kcal: 380 })],
      ['milk', food('milk', { kcal: 60 })],
    ]);

    const total = planItemsNutrition(planItemsForMealType(items, 'breakfast'), foods);
    const withMissing = planItemsNutrition(items, foods);

    expect(total.kcal).toBeCloseTo(272);
    expect(withMissing.kcal).toBeCloseTo(272);
  });
});
