import { describe, expect, it } from 'vitest';
import { levelForXp, levelProgress, xpThresholdForLevel } from '@homeos/types';
import { deriveBillStatus } from '@homeos/types';

describe('xp curve', () => {
  it('starts every member at level 1 with zero xp', () => {
    expect(levelForXp(0)).toBe(1);
    expect(xpThresholdForLevel(1)).toBe(0);
  });

  it('places level boundaries at 25n(n-1)', () => {
    expect([1, 2, 3, 4, 5].map(xpThresholdForLevel)).toEqual([0, 50, 150, 300, 500]);
  });

  it('is the exact inverse of the threshold at every boundary', () => {
    for (let level = 1; level <= 40; level += 1) {
      const threshold = xpThresholdForLevel(level);
      expect(levelForXp(threshold)).toBe(level);
      if (threshold > 0) expect(levelForXp(threshold - 1)).toBe(level - 1);
    }
  });

  it('never returns a level below 1, even for negative xp', () => {
    expect(levelForXp(-500)).toBe(1);
  });

  it('reports progress in [0, 1] within the current level', () => {
    expect(levelProgress(0)).toBe(0);
    expect(levelProgress(50)).toBe(0); // exactly at the level-2 floor
    expect(levelProgress(100)).toBeCloseTo(0.5, 5); // halfway from 50 → 150
    expect(levelProgress(149)).toBeGreaterThan(0.98);
  });
});

describe('deriveBillStatus', () => {
  const base = { dueOn: '2026-03-10', paid: false, cancelled: false, remindDaysBefore: 3 };

  it('is UPCOMING outside the reminder window', () => {
    expect(deriveBillStatus({ ...base, today: '2026-03-01' })).toBe('UPCOMING');
  });

  it('becomes DUE once inside the reminder window', () => {
    expect(deriveBillStatus({ ...base, today: '2026-03-07' })).toBe('DUE');
    expect(deriveBillStatus({ ...base, today: '2026-03-10' })).toBe('DUE');
  });

  it('becomes OVERDUE the day after the due date', () => {
    expect(deriveBillStatus({ ...base, today: '2026-03-11' })).toBe('OVERDUE');
  });

  it('lets PAID and CANCELLED win over the date', () => {
    expect(deriveBillStatus({ ...base, today: '2026-03-11', paid: true })).toBe('PAID');
    expect(deriveBillStatus({ ...base, today: '2026-03-11', cancelled: true })).toBe('CANCELLED');
  });

  it('treats cancellation as more final than payment', () => {
    expect(deriveBillStatus({ ...base, today: '2026-03-11', paid: true, cancelled: true })).toBe(
      'CANCELLED',
    );
  });
});
