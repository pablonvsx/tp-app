import { snapshotFromFood } from './nutrition';
import type { Food, MealItem } from './types';

/**
 * An item with its copied nutrition taken again from `food`, for "Also to past entries".
 * The quantity logged stays the same.
 */
export function restampItem(item: MealItem, food: Food): MealItem {
  return { ...item, ...snapshotFromFood(food) };
}
