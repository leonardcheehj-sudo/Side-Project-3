import { describe, expect, it } from 'vitest';
import type { RecurrenceRule } from '@homeos/types';
import { generateOccurrences, nextOccurrence, rotateAssignee } from './recurrence';

const rule = (overrides: Partial<RecurrenceRule>): RecurrenceRule => ({
  frequency: 'DAILY',
  daysOfWeek: [],
  dayOfMonth: null,
  intervalDays: null,
  timeOfDay: '09:00',
  until: null,
  ...overrides,
});

const day = (iso: string): Date => new Date(`${iso}T00:00:00.000Z`);

describe('generateOccurrences', () => {
  it('emits one occurrence per day for DAILY', () => {
    const result = generateOccurrences({
      rule: rule({ frequency: 'DAILY' }),
      anchor: day('2026-03-01'),
      windowStart: day('2026-03-01'),
      windowEnd: day('2026-03-05'),
    });

    // 2026-03-05T00:00Z is the window end, so that day's 09:00 falls outside it.
    expect(result).toEqual([
      '2026-03-01T09:00:00.000Z',
      '2026-03-02T09:00:00.000Z',
      '2026-03-03T09:00:00.000Z',
      '2026-03-04T09:00:00.000Z',
    ]);
  });

  it('emits only the anchor day for ONCE', () => {
    const result = generateOccurrences({
      rule: rule({ frequency: 'ONCE' }),
      anchor: day('2026-03-03'),
      windowStart: day('2026-03-01'),
      windowEnd: day('2026-03-10'),
    });
    expect(result).toEqual(['2026-03-03T09:00:00.000Z']);
  });

  it('honours daysOfWeek for WEEKLY', () => {
    // 2026-03-02 is a Monday.
    const result = generateOccurrences({
      rule: rule({ frequency: 'WEEKLY', daysOfWeek: [1, 4] }), // Mon, Thu
      anchor: day('2026-03-01'),
      windowStart: day('2026-03-01'),
      windowEnd: day('2026-03-13'),
    });

    expect(result).toEqual([
      '2026-03-02T09:00:00.000Z', // Mon
      '2026-03-05T09:00:00.000Z', // Thu
      '2026-03-09T09:00:00.000Z', // Mon
      '2026-03-12T09:00:00.000Z', // Thu
    ]);
  });

  it('clamps a MONTHLY day-31 rule to the last day of shorter months', () => {
    const result = generateOccurrences({
      rule: rule({ frequency: 'MONTHLY', dayOfMonth: 31 }),
      anchor: day('2026-01-01'),
      windowStart: day('2026-01-01'),
      windowEnd: day('2026-05-01'),
    });

    expect(result).toEqual([
      '2026-01-31T09:00:00.000Z',
      '2026-02-28T09:00:00.000Z', // clamped — 2026 is not a leap year
      '2026-03-31T09:00:00.000Z',
      '2026-04-30T09:00:00.000Z', // clamped
    ]);
  });

  it('clamps to 29 February in a leap year', () => {
    const result = generateOccurrences({
      rule: rule({ frequency: 'MONTHLY', dayOfMonth: 30 }),
      anchor: day('2028-02-01'),
      windowStart: day('2028-02-01'),
      windowEnd: day('2028-03-01'),
    });
    expect(result).toEqual(['2028-02-29T09:00:00.000Z']);
  });

  it('counts CUSTOM intervals from the anchor, not the window', () => {
    const result = generateOccurrences({
      rule: rule({ frequency: 'CUSTOM', intervalDays: 3 }),
      anchor: day('2026-03-01'),
      windowStart: day('2026-03-05'), // mid-cycle
      windowEnd: day('2026-03-12'),
    });

    // Anchor + 3n: Mar 1, 4, 7, 10 … only 7 and 10 fall inside the window.
    expect(result).toEqual(['2026-03-07T09:00:00.000Z', '2026-03-10T09:00:00.000Z']);
  });

  it('never emits before the anchor', () => {
    const result = generateOccurrences({
      rule: rule({ frequency: 'DAILY' }),
      anchor: day('2026-03-10'),
      windowStart: day('2026-03-01'),
      windowEnd: day('2026-03-12'),
    });
    expect(result).toEqual(['2026-03-10T09:00:00.000Z', '2026-03-11T09:00:00.000Z']);
  });

  it('stops at `until`', () => {
    const result = generateOccurrences({
      rule: rule({ frequency: 'DAILY', until: '2026-03-03T12:00:00.000Z' }),
      anchor: day('2026-03-01'),
      windowStart: day('2026-03-01'),
      windowEnd: day('2026-03-10'),
    });
    expect(result).toEqual([
      '2026-03-01T09:00:00.000Z',
      '2026-03-02T09:00:00.000Z',
      '2026-03-03T09:00:00.000Z',
    ]);
  });

  it('respects the limit', () => {
    const result = generateOccurrences({
      rule: rule({ frequency: 'DAILY' }),
      anchor: day('2026-03-01'),
      windowStart: day('2026-03-01'),
      windowEnd: day('2027-03-01'),
      limit: 3,
    });
    expect(result).toHaveLength(3);
  });

  it('returns nothing for an inverted window', () => {
    const result = generateOccurrences({
      rule: rule({ frequency: 'DAILY' }),
      anchor: day('2026-03-01'),
      windowStart: day('2026-03-10'),
      windowEnd: day('2026-03-01'),
    });
    expect(result).toEqual([]);
  });

  it('is idempotent — the same window yields the same timestamps', () => {
    const window = {
      rule: rule({ frequency: 'WEEKLY', daysOfWeek: [0, 6] }),
      anchor: day('2026-03-01'),
      windowStart: day('2026-03-01'),
      windowEnd: day('2026-04-01'),
    };
    expect(generateOccurrences(window)).toEqual(generateOccurrences(window));
  });
});

describe('nextOccurrence', () => {
  it('finds the next matching instant strictly after `after`', () => {
    const result = nextOccurrence(
      rule({ frequency: 'WEEKLY', daysOfWeek: [1] }),
      day('2026-03-01'),
      new Date('2026-03-02T09:00:00.000Z'), // exactly on an occurrence
    );
    expect(result).toBe('2026-03-09T09:00:00.000Z');
  });

  it('returns null when nothing falls inside the horizon', () => {
    const result = nextOccurrence(
      rule({ frequency: 'ONCE' }),
      day('2026-03-01'),
      new Date('2026-06-01T00:00:00.000Z'),
    );
    expect(result).toBeNull();
  });
});

describe('rotateAssignee', () => {
  it('cycles through the pool by occurrence index', () => {
    const pool = ['a', 'b', 'c'];
    expect([0, 1, 2, 3, 4].map((i) => rotateAssignee(pool, i))).toEqual(['a', 'b', 'c', 'a', 'b']);
  });

  it('handles a negative index without going out of bounds', () => {
    expect(rotateAssignee(['a', 'b', 'c'], -1)).toBe('c');
  });

  it('returns null for an empty pool', () => {
    expect(rotateAssignee([], 0)).toBeNull();
  });
});
