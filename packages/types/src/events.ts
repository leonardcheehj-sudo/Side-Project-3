import { z } from 'zod';
import {
  activityVerbSchema,
  notificationChannelSchema,
  notificationKindSchema,
  suggestionKindSchema,
} from './enums';
import { familyIdSchema, isoDateTimeSchema, membershipIdSchema } from './primitives';

// ── Activity / audit log ────────────────────────────────────────────────────

/**
 * Append-only. Every mutation writes one row. Doubles as the family's activity
 * feed and as the audit trail, so it records the actor even for system actions
 * (`actorMembershipId: null` means the scheduler or an AI job did it).
 */
export const activityEntrySchema = z.object({
  id: z.string().min(1),
  familyId: familyIdSchema,
  actorMembershipId: membershipIdSchema.nullable(),
  verb: activityVerbSchema,
  /** Entity type, e.g. "Chore", "Bill". */
  subjectType: z.string().min(1).max(40),
  subjectId: z.string().min(1),
  /** Human-readable, pre-rendered server-side: "Dad approved Vacuum". */
  summary: z.string().min(1).max(240),
  /** Structured before/after for the audit trail. Never contains secrets. */
  metadata: z.record(z.string(), z.unknown()).default({}),
  createdAt: isoDateTimeSchema,
});
export type ActivityEntry = z.infer<typeof activityEntrySchema>;

// ── Notifications ───────────────────────────────────────────────────────────

export const notificationSchema = z.object({
  id: z.string().min(1),
  familyId: familyIdSchema,
  recipientMembershipId: membershipIdSchema,
  kind: notificationKindSchema,
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(500),
  /** Deep link into the app, e.g. "/chores/abc123". */
  deepLink: z.string().max(300).nullable(),
  channels: z.array(notificationChannelSchema).min(1),
  readAt: isoDateTimeSchema.nullable(),
  /** Null until the push provider accepts it. */
  deliveredAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
});
export type Notification = z.infer<typeof notificationSchema>;

export const notificationPreferencesSchema = z.object({
  membershipId: membershipIdSchema,
  /** Family-local `HH:mm`. */
  morningDigestAt: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
  eveningDigestAt: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
  /** Kinds the member has opted out of. */
  mutedKinds: z.array(notificationKindSchema).default([]),
  pushEnabled: z.boolean().default(true),
  emailEnabled: z.boolean().default(true),
});
export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;

export const deviceTokenSchema = z.object({
  id: z.string().min(1),
  membershipId: membershipIdSchema,
  token: z.string().min(1),
  platform: z.enum(['ios', 'android', 'web']),
  lastSeenAt: isoDateTimeSchema,
});
export type DeviceToken = z.infer<typeof deviceTokenSchema>;

// ── AI suggestions ──────────────────────────────────────────────────────────

/**
 * The AI never mutates the household directly. It proposes; a parent accepts.
 * `payload` is the exact command that will run on acceptance, so the accept
 * endpoint re-validates it against the corresponding input schema rather than
 * trusting the model's output.
 */
export const aiSuggestionSchema = z.object({
  id: z.string().min(1),
  familyId: familyIdSchema,
  kind: suggestionKindSchema,
  title: z.string().min(1).max(160),
  rationale: z.string().min(1).max(500),
  /** Model's self-reported confidence, in [0, 1]. Advisory only. */
  confidence: z.number().min(0).max(1),
  payload: z.record(z.string(), z.unknown()),
  acceptedAt: isoDateTimeSchema.nullable(),
  dismissedAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
});
export type AiSuggestion = z.infer<typeof aiSuggestionSchema>;
