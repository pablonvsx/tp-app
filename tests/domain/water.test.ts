import { latestWaterLog, waterProgress, waterTotal } from '@/domain/water';

import { waterLog } from '../support/diet-factory';

describe('waterTotal', () => {
  it('adds the amounts', () => {
    expect(waterTotal([])).toBe(0);
    expect(
      waterTotal([waterLog('a', '2026-12-16', '08:00', 250), waterLog('b', '2026-12-16', '12:30', 500)]),
    ).toBe(750);
  });
});

describe('waterProgress', () => {
  it('shows the fraction and what is left', () => {
    expect(waterProgress(1000, 2500)).toEqual({ fraction: 0.4, remainingMl: 1500, reached: false });
  });

  it('caps at the target', () => {
    expect(waterProgress(3000, 2500)).toEqual({ fraction: 1, remainingMl: 0, reached: true });
    expect(waterProgress(2500, 2500)?.reached).toBe(true);
  });

  it('is null without a target', () => {
    expect(waterProgress(500, null)).toBeNull();
    expect(waterProgress(500, 0)).toBeNull();
  });
});

describe('latestWaterLog', () => {
  it('picks the latest by date and time', () => {
    const logs = [
      waterLog('a', '2026-12-16', '12:30', 500),
      waterLog('b', '2026-12-16', '08:00', 250),
      waterLog('c', '2026-12-15', '23:00', 250),
    ];

    expect(latestWaterLog(logs)?.id).toBe('a');
  });

  it('takes the one listed last on a tie', () => {
    const logs = [waterLog('a', '2026-12-16', '09:00', 250), waterLog('b', '2026-12-16', '09:00', 500)];

    expect(latestWaterLog(logs)?.id).toBe('b');
  });

  it('is null with no logs', () => {
    expect(latestWaterLog([])).toBeNull();
  });
});
