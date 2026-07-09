import type { RecurrenceRule } from '@homeos/types';

/**
 * Recurrence expansion.
 *
 * Deliberately materialises occurrences into a bounded window rather than
 * generating an infinite stream: the scheduler asks for "the next 14 days" and
 * gets an array it can diff against existing `ChoreInstance` rows. Idempotent —
 * running it twice over the same window yields identical timestamps, so the
 * scheduler can upsert on `(choreId, dueAt)` and never double-create.
 *
 * Timezone caveat: all arithmetic is UTC-anchored. `timeOfDay` is applied as a
 * UTC wall-clock time. For households straddling a DST boundary this can drift
 * by an hour; the fix is to pass an IANA zone and use `Intl.DateTimeFormat` to
 * resolve the local offset per occurrence. Correct for the common case, and the
 * seam is here rather than scattered through the scheduler.
 */

const MS_PER_DAY = 86_400_000;

const startOfUtcDay = (value: Date): Date =>
  new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));

const daysInMonth = (year: number, monthIndex: number): number =>
  new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

const applyTimeOfDay = (day: Date, timeOfDay: string): Date => {
  const [hours, minutes] = timeOfDay.split(':');
  return new Date(
    Date.UTC(
      day.getUTCFullYear(),
      day.getUTCMonth(),
      day.getUTCDate(),
      Number(hours ?? 0),
      Number(minutes ?? 0),
    ),
  );
};

export interface OccurrenceWindow {
  readonly rule: RecurrenceRule;
  /** The chore's first eligible day. CUSTOM intervals count from here. */
  readonly anchor: Date;
  readonly windowStart: Date;
  readonly windowEnd: Date;
  /** Hard cap, defending against a pathological window. */
  readonly limit?: number;
}

const matchesOn = (rule: RecurrenceRule, day: Date, anchorDay: Date): boolean => {
  switch (rule.frequency) {
    case 'ONCE':
      return day.getTime() === anchorDay.getTime();

    case 'DAILY':
      return true;

    case 'WEEKLY':
      return rule.daysOfWeek.includes(day.getUTCDay());

    case 'MONTHLY': {
      if (rule.dayOfMonth === null) return false;
      // A "31st" rule fires on the 30th of April and the 28th of February.
      const lastDay = daysInMonth(day.getUTCFullYear(), day.getUTCMonth());
      return day.getUTCDate() === Math.min(rule.dayOfMonth, lastDay);
    }

    case 'CUSTOM': {
      if (rule.intervalDays === null) return false;
      const elapsedDays = Math.round((day.getTime() - anchorDay.getTime()) / MS_PER_DAY);
      return elapsedDays >= 0 && elapsedDays % rule.intervalDays === 0;
    }
  }
};

/** Occurrences within `[windowStart, windowEnd]`, ascending, as ISO strings. */
export const generateOccurrences = ({
  rule,
  anchor,
  windowStart,
  windowEnd,
  limit = 500,
}: OccurrenceWindow): string[] => {
  if (windowEnd.getTime() < windowStart.getTime()) return [];

  const anchorDay = startOfUtcDay(anchor);
  const until = rule.until === null ? null : new Date(rule.until);
  const occurrences: string[] = [];

  // Never scan before the chore existed.
  const firstDay = new Date(Math.max(startOfUtcDay(windowStart).getTime(), anchorDay.getTime()));
  const lastDay = startOfUtcDay(windowEnd);

  for (
    let day = firstDay;
    day.getTime() <= lastDay.getTime() && occurrences.length < limit;
    day = new Date(day.getTime() + MS_PER_DAY)
  ) {
    if (!matchesOn(rule, day, anchorDay)) continue;

    const occurrence = applyTimeOfDay(day, rule.timeOfDay);
    if (occurrence.getTime() < windowStart.getTime()) continue;
    if (occurrence.getTime() > windowEnd.getTime()) continue;
    if (until !== null && occurrence.getTime() > until.getTime()) break;

    occurrences.push(occurrence.toISOString());
  }

  return occurrences;
};

/** The soonest occurrence strictly after `after`, or null within `horizonDays`. */
export const nextOccurrence = (
  rule: RecurrenceRule,
  anchor: Date,
  after: Date,
  horizonDays = 366,
): string | null => {
  const windowStart = new Date(after.getTime() + 1);
  const windowEnd = new Date(after.getTime() + horizonDays * MS_PER_DAY);
  const [first] = generateOccurrences({ rule, anchor, windowStart, windowEnd, limit: 1 });
  return first ?? null;
};

/**
 * Round-robin assignment for `ROTATING` chores.
 * Keyed on the occurrence index so the rotation is a pure function of the date —
 * no cursor to persist, and a replayed scheduler run assigns the same person.
 */
export const rotateAssignee = <T>(pool: readonly T[], occurrenceIndex: number): T | null => {
  if (pool.length === 0) return null;
  const index = ((occurrenceIndex % pool.length) + pool.length) % pool.length;
  return pool[index] ?? null;
};
