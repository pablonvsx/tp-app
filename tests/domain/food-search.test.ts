import { searchFoods } from '@/domain/food-search';

import { food } from '../support/diet-factory';

const foods = [
  food('rice', { name: 'Cooked rice' }),
  food('beans', { name: 'Black beans', favorite: true }),
  food('acai', { name: 'Açaí pulp' }),
  food('cake', { name: 'Carrot cake', type: 'recipe' }),
  food('old', { name: 'Old cereal', archived: true }),
];

const ids = (list: readonly { id: string }[]) => list.map((item) => item.id);

describe('searchFoods', () => {
  it('hides archived foods unless asked', () => {
    expect(ids(searchFoods(foods))).not.toContain('old');
    expect(ids(searchFoods(foods, { includeArchived: true }))).toContain('old');
  });

  it('matches part of the name, ignoring case and accents', () => {
    expect(ids(searchFoods(foods, { query: 'ACAI' }))).toEqual(['acai']);
    expect(ids(searchFoods(foods, { query: 'rice' }))).toEqual(['rice']);
    expect(ids(searchFoods(foods, { query: 'zzz' }))).toEqual([]);
  });

  it('puts favorites first, then recent foods, then the rest by name', () => {
    const result = searchFoods(foods, { recentIds: ['cake', 'rice'] });

    expect(ids(result)).toEqual(['beans', 'cake', 'rice', 'acai']);
  });

  it('filters favorites, recipes and recent foods', () => {
    expect(ids(searchFoods(foods, { filter: 'favorites' }))).toEqual(['beans']);
    expect(ids(searchFoods(foods, { filter: 'recipes' }))).toEqual(['cake']);
    expect(ids(searchFoods(foods, { filter: 'recent', recentIds: ['rice', 'acai'] }))).toEqual([
      'rice',
      'acai',
    ]);
  });
});
