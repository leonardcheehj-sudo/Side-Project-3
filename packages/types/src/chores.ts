import { z } from 'zod';
import {
  assignmentStrategySchema,
  choreStatusSchema,
  recurrenceFrequencySchema,
  taskPrioritySchema,
} from './enums';
import {
  choreIdSchema,
  choreInstanceIdSchema,
  familyIdSchema,
  isoDateTimeSchema,
  membershipIdSchema,
  taskIdSchema,
  timeOfDaySchema,
} from './primitives';

/**
 * Recurrence rule.
 *
 * Deliberately narrower than RFC-5545 RRULE: households do not need BYSETPOS.
 * `CUSTOM` uses `intervalDays` (e.g. "every 3 days"); `WEEKLY` uses `daysOfWeek`
 * (0 = Sunday); `MONTHLY` uses `dayOfMonth`, clamped to the month's last day.
 */
export const recurrenceRuleSchema = z
  .object({
    frequency: recurrenceFrequencySchema,
    /** 0 = Sunday … 6 = Saturday. Only meaningful when frequency = WEEKLY. */
    daysOfWeek: z.array(z.number().int().min(0).max(6)).default([]),
    /** 1–31, clamped to the month's final day. Only when frequency = MONTHLY. */
    dayOfMonth: z.number().int().min(1).max(31).nullable().default(null),
    /** Only when frequency = CUSTOM. */
    intervalDays: z.number().int().min(1).max(365).nullable().default(null),
    /** When instances materialise, family-local. */
    timeOfDay: timeOfDaySchema.default('09:00'),
    /** Stop generating instances after this instant. Null = indefinite. */
    until: isoDateTimeSchema.nullable().default(null),
  })
  .refine((rule) => rule.frequency !== 'WEEKLY' || rule.daysOfWeek.length > 0, {
    message: 'A WEEKLY recurrence must select at least one day of the week.',
    path: ['daysOfWeek'],
  })
  .refine((rule) => rule.frequency !== 'MONTHLY' || rule.dayOfMonth !== null, {
    message: 'A MONTHLY recurrence must specify a day of the month.',
    path: ['dayOfMonth'],
  })
  .refine((rule) => rule.frequency !== 'CUSTOM' || rule.intervalDays !== null, {
    message: 'A CUSTOM recurrence must specify an interval in days.',
    path: ['intervalDays'],
  });
export type RecurrenceRule = z.infer<typeof recurrenceRuleSchema>;

/**
 * A chore *definition* — the template. Materialised into `ChoreInstance` rows,
 * one per occurrence. Editing a definition never rewrites history: past
 * instances keep the points and title they were completed under.
 */
export const choreSchema = z.object({
  id: choreIdSchema,
  familyId: familyIdSchema,
  title: z.string().min(1).max(120),
  description: z.string().max(2000).nullable(),
  /** Room/zone, e.g. "Kitchen". Used for grouping in the UI. */
  area: z.string().max(60).nullable(),
  priority: taskPrioritySchema,
  /** XP awarded on approval. */
  points: z.number().int().min(0).max(1000),
  /** Rough effort, used by analytics to compute "hours contributed". */
  estimatedMinutes: z.number().int().min(1).max(600).nullable(),
  strategy: assignmentStrategySchema,
  /** Empty for EVERYONE; the rotation pool for ROTATING. */
  assigneeMembershipIds: z.array(membershipIdSchema),
  recurrence: recurrenceRuleSchema,
  /** Whether a parent must approve before points are awarded. */
  requiresApproval: z.boolean(),
  archivedAt: isoDateTimeSchema.nullable(),
  createdByMembershipId: membershipIdSchema,
  createdAt: isoDateTimeSchema,
});
export type Chore = z.infer<typeof choreSchema>;

/** One concrete occurrence of a chore on a specific day. */
export const choreInstanceSchema = z.object({
  id: choreInstanceIdSchema,
  choreId: choreIdSchema,
  familyId: familyIdSchema,
  /** Snapshotted from the definition so history is immutable. */
  title: z.string().min(1).max(120),
  points: z.number().int().min(0),
  assignedToMembershipId: membershipIdSchema.nullable(),
  status: choreStatusSchema,
  dueAt: isoDateTimeSchema,
  submittedAt: isoDateTimeSchema.nullable(),
  reviewedAt: isoDateTimeSchema.nullable(),
  reviewedByMembershipId: membershipIdSchema.nullable(),
  /** Parent's note when rejecting. */
  reviewNote: z.string().max(500).nullable(),
  /** Optional proof-of-completion upload. */
  photoUrl: z.url().nullable(),
});
export type ChoreInstance = z.infer<typeof choreInstanceSchema>;

/** A private, non-gamified to-do belonging to a single member. */
export const taskSchema = z.object({
  id: taskIdSchema,
  familyId: familyIdSchema,
  ownerMembershipId: membershipIdSchema,
  title: z.string().min(1).max(200),
  notes: z.string().max(2000).nullable(),
  priority: taskPrioritySchema,
  dueAt: isoDateTimeSchema.nullable(),
  completedAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
});
export type Task = z.infer<typeof taskSchema>;

// ── Commands ────────────────────────────────────────────────────────────────

export const createChoreInputSchema = z
  .object({
    familyId: familyIdSchema,
    title: z.string().min(1).max(120),
    description: z.string().max(2000).nullable().default(null),
    area: z.string().max(60).nullable().default(null),
    priority: taskPrioritySchema.default('NORMAL'),
    points: z.number().int().min(0).max(1000).default(10),
    estimatedMinutes: z.number().int().min(1).max(600).nullable().default(null),
    strategy: assignmentStrategySchema.default('SINGLE'),
    assigneeMembershipIds: z.array(membershipIdSchema).default([]),
    recurrence: recurrenceRuleSchema,
    requiresApproval: z.boolean().default(true),
  })
  .refine((input) => input.strategy === 'EVERYONE' || input.assigneeMembershipIds.length > 0, {
    message: 'Select at least one assignee, or use the EVERYONE strategy.',
    path: ['assigneeMembershipIds'],
  })
  .refine((input) => input.strategy !== 'SINGLE' || input.assigneeMembershipIds.length === 1, {
    message: 'A SINGLE-assignee chore must have exactly one assignee.',
    path: ['assigneeMembershipIds'],
  });
export type CreateChoreInput = z.infer<typeof createChoreInputSchema>;

export const submitChoreInputSchema = z.object({
  instanceId: choreInstanceIdSchema,
  photoUrl: z.url().nullable().default(null),
});
export type SubmitChoreInput = z.infer<typeof submitChoreInputSchema>;

export const reviewChoreInputSchema = z.object({
  instanceId: choreInstanceIdSchema,
  approved: z.boolean(),
  note: z.string().max(500).nullable().default(null),
});
export type ReviewChoreInput = z.infer<typeof reviewChoreInputSchema>;
