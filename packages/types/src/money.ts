import { z } from 'zod';
import {
  billCategorySchema,
  billStatusSchema,
  planSchema,
  subscriptionStatusSchema,
} from './enums';
import {
  billIdSchema,
  familyIdSchema,
  isoDateSchema,
  isoDateTimeSchema,
  membershipIdSchema,
  moneySchema,
} from './primitives';
import { recurrenceRuleSchema } from './chores';

/**
 * Bills are PARENT-only. Enforced at the authorization layer, not here — but the
 * type carries `visibleToRoles` so the client can render without a round-trip.
 */
export const billSchema = z.object({
  id: billIdSchema,
  familyId: familyIdSchema,
  name: z.string().min(1).max(120),
  category: billCategorySchema,
  amount: moneySchema,
  /** Null for one-off bills. */
  recurrence: recurrenceRuleSchema.nullable(),
  dueOn: isoDateSchema,
  status: billStatusSchema,
  /** Which member is nominally responsible for paying. */
  ownerMembershipId: membershipIdSchema.nullable(),
  /** e.g. "Con Edison", "Netflix". */
  vendor: z.string().max(120).nullable(),
  notes: z.string().max(2000).nullable(),
  autoPay: z.boolean(),
  /** Days before `dueOn` to fire the reminder. */
  remindDaysBefore: z.number().int().min(0).max(60),
  archivedAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
});
export type Bill = z.infer<typeof billSchema>;

export const billPaymentSchema = z.object({
  id: z.string().min(1),
  billId: billIdSchema,
  familyId: familyIdSchema,
  amount: moneySchema,
  paidOn: isoDateSchema,
  paidByMembershipId: membershipIdSchema,
  /** Receipt or statement upload. */
  receiptUrl: z.url().nullable(),
  createdAt: isoDateTimeSchema,
});
export type BillPayment = z.infer<typeof billPaymentSchema>;

/**
 * Derive a bill's status from its due date and payment history.
 * Pure, so it can run identically on the server and in optimistic client updates.
 */
export const deriveBillStatus = (input: {
  dueOn: string;
  paid: boolean;
  cancelled: boolean;
  /** `YYYY-MM-DD` in the family's timezone. */
  today: string;
  remindDaysBefore: number;
}): z.infer<typeof billStatusSchema> => {
  if (input.cancelled) return 'CANCELLED';
  if (input.paid) return 'PAID';

  const dueMs = Date.parse(`${input.dueOn}T00:00:00Z`);
  const todayMs = Date.parse(`${input.today}T00:00:00Z`);
  if (Number.isNaN(dueMs) || Number.isNaN(todayMs)) return 'UPCOMING';

  const daysUntilDue = Math.round((dueMs - todayMs) / 86_400_000);
  if (daysUntilDue < 0) return 'OVERDUE';
  if (daysUntilDue <= input.remindDaysBefore) return 'DUE';
  return 'UPCOMING';
};

// ── Subscription / plans ────────────────────────────────────────────────────

export const planLimitsSchema = z.object({
  maxMembers: z.number().int().positive(),
  maxActiveChores: z.number().int().positive(),
  billTracking: z.boolean(),
  aiSuggestions: z.boolean(),
  analyticsHistoryDays: z.number().int().nonnegative(),
  prioritySupport: z.boolean(),
});
export type PlanLimits = z.infer<typeof planLimitsSchema>;

export const planLimits: Record<z.infer<typeof planSchema>, PlanLimits> = {
  FREE: {
    maxMembers: 4,
    maxActiveChores: 15,
    billTracking: false,
    aiSuggestions: false,
    analyticsHistoryDays: 30,
    prioritySupport: false,
  },
  PRO: {
    maxMembers: 8,
    maxActiveChores: 200,
    billTracking: true,
    aiSuggestions: true,
    analyticsHistoryDays: 365,
    prioritySupport: false,
  },
  FAMILY_PLUS: {
    maxMembers: 20,
    maxActiveChores: 1000,
    billTracking: true,
    aiSuggestions: true,
    analyticsHistoryDays: 3650,
    prioritySupport: true,
  },
};

export const subscriptionSchema = z.object({
  id: z.string().min(1),
  familyId: familyIdSchema,
  plan: planSchema,
  status: subscriptionStatusSchema,
  /** Null on the FREE plan and for local/dev payments. */
  externalCustomerId: z.string().nullable(),
  externalSubscriptionId: z.string().nullable(),
  currentPeriodEnd: isoDateTimeSchema.nullable(),
  cancelAtPeriodEnd: z.boolean(),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

// ── Commands ────────────────────────────────────────────────────────────────

export const createBillInputSchema = z.object({
  familyId: familyIdSchema,
  name: z.string().min(1).max(120),
  category: billCategorySchema,
  amount: moneySchema,
  dueOn: isoDateSchema,
  recurrence: recurrenceRuleSchema.nullable().default(null),
  ownerMembershipId: membershipIdSchema.nullable().default(null),
  vendor: z.string().max(120).nullable().default(null),
  notes: z.string().max(2000).nullable().default(null),
  autoPay: z.boolean().default(false),
  remindDaysBefore: z.number().int().min(0).max(60).default(3),
});
export type CreateBillInput = z.infer<typeof createBillInputSchema>;

export const recordPaymentInputSchema = z.object({
  billId: billIdSchema,
  amount: moneySchema,
  paidOn: isoDateSchema,
  receiptUrl: z.url().nullable().default(null),
});
export type RecordPaymentInput = z.infer<typeof recordPaymentInputSchema>;
