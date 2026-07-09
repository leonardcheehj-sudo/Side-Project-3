import { z } from 'zod';
import { familyRoleSchema, inviteStatusSchema, planSchema } from './enums';
import { familyIdSchema, isoDateTimeSchema, membershipIdSchema, userIdSchema } from './primitives';

export const userSchema = z.object({
  id: userIdSchema,
  email: z.email(),
  displayName: z.string().min(1).max(80),
  avatarUrl: z.url().nullable(),
  /** IANA zone, e.g. "America/New_York". Drives digest timing and due-date math. */
  timeZone: z.string().min(1),
  locale: z.string().min(2).default('en-US'),
  createdAt: isoDateTimeSchema,
});
export type User = z.infer<typeof userSchema>;

export const familySchema = z.object({
  id: familyIdSchema,
  name: z.string().min(1).max(80),
  /** Short human code shown on the invite screen, e.g. "SWIFT-OTTER-42". */
  joinCode: z.string().min(4).max(32),
  timeZone: z.string().min(1),
  currency: z.string().length(3),
  plan: planSchema,
  createdAt: isoDateTimeSchema,
});
export type Family = z.infer<typeof familySchema>;

export const membershipSchema = z.object({
  id: membershipIdSchema,
  familyId: familyIdSchema,
  userId: userIdSchema,
  role: familyRoleSchema,
  /** Display name scoped to this family — a child may be "Johnny" here, "Jonathan" elsewhere. */
  nickname: z.string().min(1).max(40).nullable(),
  /** Denormalised gamification counters; source of truth is the XP ledger. */
  xp: z.number().int().nonnegative(),
  level: z.number().int().positive(),
  currentStreakDays: z.number().int().nonnegative(),
  longestStreakDays: z.number().int().nonnegative(),
  joinedAt: isoDateTimeSchema,
  removedAt: isoDateTimeSchema.nullable(),
});
export type Membership = z.infer<typeof membershipSchema>;

/** A membership joined with its user — the shape most UI actually wants. */
export const familyMemberSchema = membershipSchema.extend({
  user: userSchema,
});
export type FamilyMember = z.infer<typeof familyMemberSchema>;

export const inviteSchema = z.object({
  id: z.string().min(1),
  familyId: familyIdSchema,
  /** Null for open link/QR invites that anyone with the token may accept. */
  email: z.email().nullable(),
  role: familyRoleSchema,
  /** Opaque, single-use, high-entropy. Never logged. */
  token: z.string().min(16),
  status: inviteStatusSchema,
  invitedByUserId: userIdSchema,
  expiresAt: isoDateTimeSchema,
  acceptedAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
});
export type Invite = z.infer<typeof inviteSchema>;

// ── Commands ────────────────────────────────────────────────────────────────

export const createFamilyInputSchema = z.object({
  name: z.string().min(1).max(80),
  timeZone: z.string().min(1),
  currency: z.string().length(3).default('USD'),
});
export type CreateFamilyInput = z.infer<typeof createFamilyInputSchema>;

export const inviteMemberInputSchema = z.object({
  familyId: familyIdSchema,
  email: z.email().nullable().default(null),
  role: familyRoleSchema.default('CHILD'),
  /** Hours until the invite token stops working. */
  expiresInHours: z
    .number()
    .int()
    .min(1)
    .max(24 * 30)
    .default(72),
});
export type InviteMemberInput = z.infer<typeof inviteMemberInputSchema>;

export const acceptInviteInputSchema = z.object({
  token: z.string().min(16),
});
export type AcceptInviteInput = z.infer<typeof acceptInviteInputSchema>;

export const updateMemberRoleInputSchema = z.object({
  membershipId: membershipIdSchema,
  role: familyRoleSchema,
});
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleInputSchema>;
