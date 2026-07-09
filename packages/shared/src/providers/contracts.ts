import type { FamilyRole, Plan } from '@homeos/types';

/**
 * Port definitions for every external dependency.
 *
 * The application layer depends only on these interfaces. Vendors (Clerk,
 * Stripe, Supabase, OpenAI, FCM) are adapters chosen at composition time from
 * `HOMEOS_*_PROVIDER`, which is what lets the whole product boot with no keys.
 */

// ── Auth ────────────────────────────────────────────────────────────────────

export interface AuthenticatedPrincipal {
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
}

export interface FamilyScopedPrincipal extends AuthenticatedPrincipal {
  readonly familyId: string;
  readonly membershipId: string;
  readonly role: FamilyRole;
}

export interface AuthProvider {
  readonly name: string;
  /**
   * Resolve a bearer token / session cookie to a principal.
   * Returns null for an absent or invalid credential — it must not throw for
   * ordinary "not logged in", only for provider outages.
   */
  verify(credential: string): Promise<AuthenticatedPrincipal | null>;
}

// ── Storage ─────────────────────────────────────────────────────────────────

export interface StoredObject {
  readonly key: string;
  readonly url: string;
  readonly sizeBytes: number;
  readonly contentType: string;
}

export interface StorageProvider {
  readonly name: string;
  put(key: string, body: Uint8Array, contentType: string): Promise<StoredObject>;
  /** Presigned, read-only, expiring. */
  signedUrl(key: string, expiresInSeconds: number): Promise<string>;
  remove(key: string): Promise<void>;
}

// ── Payments ────────────────────────────────────────────────────────────────

export interface CheckoutSession {
  readonly id: string;
  readonly url: string;
}

export interface PaymentsProvider {
  readonly name: string;
  createCheckoutSession(input: {
    familyId: string;
    plan: Exclude<Plan, 'FREE'>;
    successUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutSession>;
  /** Verify a webhook signature and return the parsed event, or null if forged. */
  parseWebhook(rawBody: string, signature: string): Promise<{ type: string; data: unknown } | null>;
}

// ── AI ──────────────────────────────────────────────────────────────────────

/** Everything the suggestion engine is allowed to see. Deliberately narrow. */
export interface HouseholdSnapshot {
  readonly familyName: string;
  readonly timeZone: string;
  readonly members: ReadonlyArray<{ nickname: string; role: FamilyRole }>;
  readonly recentChoreTitles: readonly string[];
  readonly upcomingBillNames: readonly string[];
  readonly recentGroceryItems: readonly string[];
  /** ISO date, family-local. */
  readonly today: string;
}

export interface SuggestionDraft {
  readonly kind:
    | 'RECURRING_CHORE'
    | 'SHOPPING_LIST'
    | 'CALENDAR_EVENT'
    | 'BILL_REMINDER'
    | 'MAINTENANCE';
  readonly title: string;
  readonly rationale: string;
  readonly confidence: number;
  readonly payload: Record<string, unknown>;
}

export interface AiProvider {
  readonly name: string;
  suggest(snapshot: HouseholdSnapshot): Promise<SuggestionDraft[]>;
  /** Free-text household Q&A, e.g. "What needs to be done today?" */
  ask(snapshot: HouseholdSnapshot, question: string): Promise<string>;
}

// ── Push ────────────────────────────────────────────────────────────────────

export interface PushMessage {
  readonly title: string;
  readonly body: string;
  readonly deepLink: string | null;
  readonly deviceTokens: readonly string[];
}

export interface PushReceipt {
  readonly delivered: number;
  readonly failed: number;
  /** Tokens the provider reported as permanently invalid; caller should prune them. */
  readonly invalidTokens: readonly string[];
}

export interface PushProvider {
  readonly name: string;
  send(message: PushMessage): Promise<PushReceipt>;
}

// ── Composition root ────────────────────────────────────────────────────────

export interface Providers {
  readonly auth: AuthProvider;
  readonly storage: StorageProvider;
  readonly payments: PaymentsProvider;
  readonly ai: AiProvider;
  readonly push: PushProvider;
}
