import { toCsv } from '@/domain/csv';
import { bodyCsv, dietCsv, habitsCsv, waterCsv, workoutsCsv } from '@/domain/csv-export';

import { food, mealItem, waterLog } from '../support/diet-factory';
import { measurement } from '../support/measurement-factory';

/** The lines of a CSV, without the byte order mark. */
const lines = (csv: string) => csv.replace(/^\uFEFF/, '').split('\r\n').slice(0, -1);

describe('toCsv', () => {
  it('starts with a byte order mark and ends every line with CRLF', () => {
    expect(toCsv(['a', 'b'], [[1, 2]])).toBe('\uFEFFa,b\r\n1,2\r\n');
  });

  it('quotes commas, quotes, line breaks and surrounding spaces', () => {
    const rows = lines(toCsv(['x'], [['a,b'], ['say "hi"'], ['two\nlines'], [' padded ']]));

    expect(rows.slice(1)).toEqual(['"a,b"', '"say ""hi"""', '"two\nlines"', '" padded "']);
  });

  it('leaves null empty and keeps negative numbers as numbers', () => {
    expect(lines(toCsv(['a', 'b'], [[null, -1.5]]))[1]).toBe(',-1.5');
  });

  it('keeps text that looks like a formula as text', () => {
    const rows = lines(toCsv(['x'], [['=1+1'], ['+55'], ['-note'], ['@user'], ['fine = ok']]));

    expect(rows.slice(1)).toEqual(["'=1+1", "'+55", "'-note", "'@user", 'fine = ok']);
  });
});

describe('the area spreadsheets', () => {
  it('has one diet row per item with the values it copied', () => {
    const rice = food('rice', { name: 'Rice, cooked', kcal: 130, protein: 2.5 });

    const csv = dietCsv({
      meals: [
        {
          id: 'm',
          mealTypeId: 'lunch',
          date: '2026-12-16',
          time: '12:30',
          note: null,
          quality: 'good',
          items: [mealItem('i', rice, 150)],
        },
      ],
      mealTypes: [{ id: 'lunch', name: 'Lunch' }],
      foods: [rice],
      completedDays: new Set(['2026-12-16']),
    });

    expect(lines(csv)).toEqual([
      'date,time,meal,food,quantity,unit,kcal,protein_g,carbohydrate_g,fat_g,fiber_g,quality,note,day_complete',
      '2026-12-16,12:30,Lunch,"Rice, cooked",150,g,195,3.8,30,7.5,,good,,yes',
    ]);
  });

  it('writes water and workouts', () => {
    expect(lines(waterCsv([waterLog('a', '2026-12-16', '08:00', 250)]))[1]).toBe('2026-12-16,08:00,250');

    const csv = workoutsCsv(
      [
        {
          id: 'l',
          workoutId: 'w',
          date: '2026-12-16',
          durationMin: 32,
          distanceKm: 5,
          note: null,
          activeKcal: 300,
          effort: 'vigorous',
        },
      ],
      [{ id: 'w', name: 'Run', type: 'cardio', cardioMode: 'running', note: null, archived: false }],
    );
    expect(lines(csv)[1]).toBe('2026-12-16,Run,cardio,running,32,5,vigorous,300,');
  });

  it('names the habit and its category', () => {
    const csv = habitsCsv({
      checks: [{ id: 'c', habitId: 'h', date: '2026-12-16', state: 'not_done', comment: 'tired' }],
      habits: [{ id: 'h', name: 'Walk', categoryId: 'k' }],
      categories: [{ id: 'k', name: 'Health' }],
    });

    expect(lines(csv)[1]).toBe('2026-12-16,Health,Walk,not_done,tired');
  });

  it('writes the measurements oldest first with snake_case columns', () => {
    const rows = lines(
      bodyCsv([measurement('2026-12-16', 79), measurement('2026-12-01', 80, { armRight: 33 })]),
    );

    expect(rows[0]).toContain('date,weight_kg,neck_cm,chest_cm');
    expect(rows[0]).toContain('arm_right_cm,arm_left_cm');
    expect(rows.slice(1).map((row) => row.slice(0, 13))).toEqual(['2026-12-01,80', '2026-12-16,79']);
  });
});
