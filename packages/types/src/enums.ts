import { z } from 'zod';

/**
 * Roles are ordered by privilege. `roleRank` lets guards express
 * "at least PARENT" without hard-coding role lists at every call site.
 */
export const familyRoleSchema = z.enum(['PARENT', 'GRANDPARENT', 'CHILD', 'GUEST']);
export type FamilyRole = z.infer<typeof familyRoleSchema>;

export const roleRank: Record<FamilyRole, number> = {
  PARENT: 40,
  GRANDPARENT: 30,
  CHILD: 20,
  GUEST: 10,
};

/** True when `role` is at least as privileged as `minimum`. */
export const roleAtLeast = (role: FamilyRole, minimum: FamilyRole): boolean =>
  roleRank[role] >= roleRank[minimum];

export const choreStatusSchema = z.enum([
  'PENDING',
  'IN_PROGRESS',
  'SUBMITTED', // child marked done, awaiting parent approval
  'APPROVED',
  'REJECTED',
  'SKIPPED',
  'EXPIRED',
]);
export type ChoreStatus = z.infer<typeof choreStatusSchema>;

/** Statuses that no longer count as outstanding work. */
export const terminalChoreStatuses: readonly ChoreStatus[] = [
  'APPROVED',
  'REJECTED',
  'SKIPPED',
  'EXPIRED',
];

export const isChoreOpen = (status: ChoreStatus): boolean =>
  !terminalChoreStatuses.includes(status);

export const recurrenceFrequencySchema = z.enum(['ONCE', 'DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM']);
export type RecurrenceFrequency = z.infer<typeof recurrenceFrequencySchema>;

export const assignmentStrategySchema = z.enum([
  'SINGLE', // one named person
  'MULTIPLE', // a named subset
  'EVERYONE', // whole family
  'ROTATING', // round-robin through eligible members
]);
export type AssignmentStrategy = z.infer<typeof assignmentStrategySchema>;

export const taskPrioritySchema = z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']);
export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export const billCategorySchema = z.enum([
  'ELECTRICITY',
  'GAS',
  'WATER',
  'INTERNET',
  'PHONE',
  'MORTGAGE',
  'RENT',
  'INSURANCE',
  'SUBSCRIPTION',
  'TUITION',
  'SCHOOL_FEE',
  'MEDICAL',
  'VEHICLE',
  'OTHER',
]);
export type BillCategory = z.infer<typeof billCategorySchema>;

export const billStatusSchema = z.enum(['UPCOMING', 'DUE', 'OVERDUE', 'PAID', 'CANCELLED']);
export type BillStatus = z.infer<typeof billStatusSchema>;

export const inviteStatusSchema = z.enum(['PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED']);
export type InviteStatus = z.infer<typeof inviteStatusSchema>;

export const notificationChannelSchema = z.enum(['PUSH', 'EMAIL', 'IN_APP']);
export type NotificationChannel = z.infer<typeof notificationChannelSchema>;

export const notificationKindSchema = z.enum([
  'CHORE_ASSIGNED',
  'CHORE_DUE_SOON',
  'CHORE_OVERDUE',
  'CHORE_SUBMITTED',
  'CHORE_APPROVED',
  'BILL_DUE_SOON',
  'BILL_OVERDUE',
  'EVENT_REMINDER',
  'ANNOUNCEMENT',
  'ACHIEVEMENT_UNLOCKED',
  'MORNING_DIGEST',
  'EVENING_DIGEST',
]);
export type NotificationKind = z.infer<typeof notificationKindSchema>;

export const achievementTierSchema = z.enum(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM']);
export type AchievementTier = z.infer<typeof achievementTierSchema>;

export const planSchema = z.enum(['FREE', 'PRO', 'FAMILY_PLUS']);
export type Plan = z.infer<typeof planSchema>;

export const subscriptionStatusSchema = z.enum([
  'ACTIVE',
  'TRIALING',
  'PAST_DUE',
  'CANCELLED',
  'INCOMPLETE',
]);
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

export const suggestionKindSchema = z.enum([
  'RECURRING_CHORE',
  'SHOPPING_LIST',
  'CALENDAR_EVENT',
  'BILL_REMINDER',
  'MAINTENANCE',
]);
export type SuggestionKind = z.infer<typeof suggestionKindSchema>;

export const activityVerbSchema = z.enum([
  'CREATED',
  'UPDATED',
  'DELETED',
  'COMPLETED',
  'APPROVED',
  'REJECTED',
  'JOINED',
  'LEFT',
  'PAID',
  'INVITED',
]);
export type ActivityVerb = z.infer<typeof activityVerbSchema>;
