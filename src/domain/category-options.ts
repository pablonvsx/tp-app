import { categoryColorKeys } from '@/theme/tokens';

/** The ten colors a habit category can have: names of theme tokens, never green, red or gray. */
export const CATEGORY_COLORS: readonly string[] = categoryColorKeys;

/**
 * The icons a category can have, as Material Symbols names. A short fixed list keeps the picker
 * simple; the icon only helps tell apart colors that look alike.
 */
export const CATEGORY_ICONS = [
  'favorite',
  'self_improvement',
  'menu_book',
  'home',
  'work',
  'school',
  'fitness_center',
  'restaurant',
  'savings',
  'bedtime',
  'groups',
  'palette',
  'water_drop',
  'directions_run',
  'medication',
  'light_mode',
  'cleaning_services',
  'smartphone',
  'music_note',
  'translate',
  'code',
  'pets',
] as const;

export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/** True when a stored name is one of the icons in the list. */
export function isCategoryIcon(value: string | null): value is CategoryIcon {
  return value !== null && (CATEGORY_ICONS as readonly string[]).includes(value);
}
