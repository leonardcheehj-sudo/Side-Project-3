import { z } from 'zod';

/**
 * Branded ID types.
 *
 * Every entity gets its own nominal ID type so a `ChoreId` can never be passed
 * where a `FamilyId` is expected. At runtime these are plain strings (CUIDs from
 * Prisma); the brand exists only in the type system and is erased on compile.
 */
declare const brand: unique symbol;
export type Brand<T, TBrand extends string> = T & { readonly [brand]: TBrand };

export type UserId = Brand<string, 'UserId'>;
export type FamilyId = Brand<string, 'FamilyId'>;
export type MembershipId = Brand<string, 'MembershipId'>;
export type ChoreId = Brand<string, 'ChoreId'>;
export type ChoreInstanceId = Brand<string, 'ChoreInstanceId'>;
export type TaskId = Brand<string, 'TaskId'>;
export type EventId = Brand<string, 'EventId'>;
export type BillId = Brand<string, 'BillId'>;
export type BillPaymentId = Brand<string, 'BillPaymentId'>;
export type GroceryListId = Brand<string, 'GroceryListId'>;
export type GroceryItemId = Brand<string, 'GroceryItemId'>;
export type AchievementId = Brand<string, 'AchievementId'>;
export type InviteId = Brand<string, 'InviteId'>;
export type NotificationId = Brand<string, 'NotificationId'>;
export type ActivityId = Brand<string, 'ActivityId'>;
export type AnnouncementId = Brand<string, 'AnnouncementId'>;
export type SuggestionId = Brand<string, 'SuggestionId'>;
export type SubscriptionId = Brand<string, 'SubscriptionId'>;

/** Build a Zod schema that parses a string into a branded ID. */
const brandedId = <TBrand extends string>() =>
  z
    .string()
    .min(1)
    .transform((value) => value as Brand<string, TBrand>);

export const userIdSchema = brandedId<'UserId'>();
export const familyIdSchema = brandedId<'FamilyId'>();
export const membershipIdSchema = brandedId<'MembershipId'>();
export const choreIdSchema = brandedId<'ChoreId'>();
export const choreInstanceIdSchema = brandedId<'ChoreInstanceId'>();
export const taskIdSchema = brandedId<'TaskId'>();
export const eventIdSchema = brandedId<'EventId'>();
export const billIdSchema = brandedId<'BillId'>();
export const groceryListIdSchema = brandedId<'GroceryListId'>();
export const groceryItemIdSchema = brandedId<'GroceryItemId'>();
export const inviteIdSchema = brandedId<'InviteId'>();

/**
 * Money is stored as integer minor units (cents) with an explicit currency.
 * Floating point never touches a monetary value.
 */
export const moneySchema = z.object({
  /** Integer amount in the currency's smallest unit, e.g. 1250 === $12.50 */
  amountMinor: z.number().int(),
  /** ISO 4217, uppercase. */
  currency: z
    .string()
    .length(3)
    .regex(/^[A-Z]{3}$/),
});
export type Money = z.infer<typeof moneySchema>;

export const money = (amountMinor: number, currency = 'USD'): Money => ({
  amountMinor: Math.round(amountMinor),
  currency: currency.toUpperCase(),
});

export const formatMoney = (value: Money, locale = 'en-US'): string =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: value.currency,
  }).format(value.amountMinor / 100);

/** An ISO-8601 timestamp string. */
export const isoDateTimeSchema = z.iso.datetime();
export type IsoDateTime = z.infer<typeof isoDateTimeSchema>;

/** A calendar date with no time component, `YYYY-MM-DD`. */
export const isoDateSchema = z.iso.date();
export type IsoDate = z.infer<typeof isoDateSchema>;

/** `HH:mm` in 24-hour time, family-local. */
export const timeOfDaySchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export type TimeOfDay = z.infer<typeof timeOfDaySchema>;

export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export type HexColor = z.infer<typeof hexColorSchema>;
