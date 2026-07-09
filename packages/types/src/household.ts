import { z } from 'zod';
import { taskPrioritySchema } from './enums';
import {
  eventIdSchema,
  familyIdSchema,
  groceryItemIdSchema,
  groceryListIdSchema,
  hexColorSchema,
  isoDateTimeSchema,
  membershipIdSchema,
  moneySchema,
} from './primitives';
import { recurrenceRuleSchema } from './chores';

// ── Calendar ────────────────────────────────────────────────────────────────

export const calendarEventSchema = z
  .object({
    id: eventIdSchema,
    familyId: familyIdSchema,
    title: z.string().min(1).max(160),
    description: z.string().max(2000).nullable(),
    location: z.string().max(200).nullable(),
    startsAt: isoDateTimeSchema,
    endsAt: isoDateTimeSchema,
    allDay: z.boolean(),
    /** Empty array means the whole family. */
    attendeeMembershipIds: z.array(membershipIdSchema),
    recurrence: recurrenceRuleSchema.nullable(),
    color: hexColorSchema.nullable(),
    createdByMembershipId: membershipIdSchema,
    createdAt: isoDateTimeSchema,
  })
  .refine((event) => Date.parse(event.endsAt) >= Date.parse(event.startsAt), {
    message: 'An event cannot end before it starts.',
    path: ['endsAt'],
  });
export type CalendarEvent = z.infer<typeof calendarEventSchema>;

// ── Grocery ─────────────────────────────────────────────────────────────────

export const groceryItemSchema = z.object({
  id: groceryItemIdSchema,
  listId: groceryListIdSchema,
  name: z.string().min(1).max(120),
  quantity: z.number().positive().max(9999).default(1),
  unit: z.string().max(20).nullable(),
  /** Aisle grouping, e.g. "Produce". */
  category: z.string().max(60).nullable(),
  estimatedCost: moneySchema.nullable(),
  /** Children can request; a parent's approval is not required to add. */
  requestedByMembershipId: membershipIdSchema,
  checkedAt: isoDateTimeSchema.nullable(),
  checkedByMembershipId: membershipIdSchema.nullable(),
  createdAt: isoDateTimeSchema,
});
export type GroceryItem = z.infer<typeof groceryItemSchema>;

export const groceryListSchema = z.object({
  id: groceryListIdSchema,
  familyId: familyIdSchema,
  name: z.string().min(1).max(80),
  archivedAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
  items: z.array(groceryItemSchema),
});
export type GroceryList = z.infer<typeof groceryListSchema>;

// ── Announcements ───────────────────────────────────────────────────────────

export const announcementSchema = z.object({
  id: z.string().min(1),
  familyId: familyIdSchema,
  title: z.string().min(1).max(160),
  body: z.string().min(1).max(4000),
  priority: taskPrioritySchema,
  pinnedUntil: isoDateTimeSchema.nullable(),
  authorMembershipId: membershipIdSchema,
  createdAt: isoDateTimeSchema,
});
export type Announcement = z.infer<typeof announcementSchema>;

export const emergencyContactSchema = z.object({
  id: z.string().min(1),
  familyId: familyIdSchema,
  name: z.string().min(1).max(120),
  relationship: z.string().max(60).nullable(),
  phone: z.string().min(3).max(32),
  notes: z.string().max(500).nullable(),
});
export type EmergencyContact = z.infer<typeof emergencyContactSchema>;

// ── Commands ────────────────────────────────────────────────────────────────

export const createEventInputSchema = z
  .object({
    familyId: familyIdSchema,
    title: z.string().min(1).max(160),
    description: z.string().max(2000).nullable().default(null),
    location: z.string().max(200).nullable().default(null),
    startsAt: isoDateTimeSchema,
    endsAt: isoDateTimeSchema,
    allDay: z.boolean().default(false),
    attendeeMembershipIds: z.array(membershipIdSchema).default([]),
    recurrence: recurrenceRuleSchema.nullable().default(null),
    color: hexColorSchema.nullable().default(null),
  })
  .refine((event) => Date.parse(event.endsAt) >= Date.parse(event.startsAt), {
    message: 'An event cannot end before it starts.',
    path: ['endsAt'],
  });
export type CreateEventInput = z.infer<typeof createEventInputSchema>;

export const addGroceryItemInputSchema = z.object({
  listId: groceryListIdSchema,
  name: z.string().min(1).max(120),
  quantity: z.number().positive().max(9999).default(1),
  unit: z.string().max(20).nullable().default(null),
  category: z.string().max(60).nullable().default(null),
});
export type AddGroceryItemInput = z.infer<typeof addGroceryItemInputSchema>;
