import type { Food } from './types';

export type FoodFilter = 'all' | 'favorites' | 'recipes' | 'recent';

export interface FoodSearchOptions {
  query?: string;
  filter?: FoodFilter;
  /** Ids of recently logged foods, most recent first. */
  recentIds?: readonly string[];
  /** Archived foods are hidden unless this is set. */
  includeArchived?: boolean;
}

/** Lower case, without accents, so "acai" finds "Açaí". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Foods matching the query and filter. Favorites come first, then recent foods
 * (most recent first), then the rest by name.
 */
export function searchFoods(foods: readonly Food[], options: FoodSearchOptions = {}): Food[] {
  const { query = '', filter = 'all', recentIds = [], includeArchived = false } = options;
  const needle = normalize(query);
  const recentRank = new Map(recentIds.map((id, index) => [id, index]));

  return foods
    .filter((food) => {
      if (food.archived && !includeArchived) return false;
      if (filter === 'favorites' && !food.favorite) return false;
      if (filter === 'recipes' && food.type !== 'recipe') return false;
      if (filter === 'recent' && !recentRank.has(food.id)) return false;
      return needle === '' || normalize(food.name).includes(needle);
    })
    .sort((a, b) => {
      if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
      const rankA = recentRank.get(a.id) ?? Infinity;
      const rankB = recentRank.get(b.id) ?? Infinity;
      if (rankA !== rankB) return rankA - rankB;
      return a.name.localeCompare(b.name, 'en');
    });
}
