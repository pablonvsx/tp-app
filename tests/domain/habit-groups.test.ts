import { groupByCategory } from '@/domain/habit-groups';

const categories = [{ id: 'health' }, { id: 'home' }, { id: 'study' }];

describe('groupByCategory', () => {
  it('follows the order of the categories and keeps the order of the habits', () => {
    const habits = [
      { name: 'Read', categoryId: 'study' },
      { name: 'Stretch', categoryId: 'health' },
      { name: 'Walk', categoryId: 'health' },
    ];

    expect(groupByCategory(habits, categories)).toEqual([
      { category: { id: 'health' }, habits: [habits[1], habits[2]] },
      { category: { id: 'study' }, habits: [habits[0]] },
    ]);
  });

  it('puts habits of an unknown category at the end', () => {
    const habits = [
      { name: 'Lost', categoryId: 'gone' },
      { name: 'Sweep', categoryId: 'home' },
    ];

    expect(groupByCategory(habits, categories)).toEqual([
      { category: { id: 'home' }, habits: [habits[1]] },
      { category: null, habits: [habits[0]] },
    ]);
  });

  it('has no group when there is no habit', () => {
    expect(groupByCategory([], categories)).toEqual([]);
  });
});
