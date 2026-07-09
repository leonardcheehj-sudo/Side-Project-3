import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  AiProvider,
  AuthenticatedPrincipal,
  AuthProvider,
  CheckoutSession,
  HouseholdSnapshot,
  PaymentsProvider,
  PushMessage,
  PushProvider,
  PushReceipt,
  StorageProvider,
  StoredObject,
  SuggestionDraft,
} from './contracts';

/**
 * Local adapters.
 *
 * These are not mocks in the test-double sense — they are real, working
 * implementations backed by the filesystem and by deterministic heuristics.
 * `pnpm dev` on a fresh clone exercises the same code paths as production;
 * only the far side of the port changes.
 */

// ── Auth ────────────────────────────────────────────────────────────────────

/**
 * Dev sessions. The credential is a plain JSON payload, base64url-encoded,
 * with an HMAC-free integrity hash — enough to catch corruption, and
 * deliberately NOT enough to be mistaken for a security boundary.
 */
export class LocalAuthProvider implements AuthProvider {
  readonly name = 'local';

  static issue(principal: AuthenticatedPrincipal): string {
    const payload = Buffer.from(JSON.stringify(principal)).toString('base64url');
    const checksum = createHash('sha256').update(payload).digest('base64url').slice(0, 16);
    return `${payload}.${checksum}`;
  }

  async verify(credential: string): Promise<AuthenticatedPrincipal | null> {
    if (process.env['NODE_ENV'] === 'production') {
      throw new Error(
        'LocalAuthProvider refuses to run in production. Set HOMEOS_AUTH_PROVIDER=clerk.',
      );
    }

    const [payload, checksum] = credential.split('.');
    if (!payload || !checksum) return null;

    const expected = createHash('sha256').update(payload).digest('base64url').slice(0, 16);
    if (expected !== checksum) return null;

    try {
      const decoded: unknown = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (typeof decoded !== 'object' || decoded === null) return null;
      const candidate = decoded as Record<string, unknown>;
      if (typeof candidate['userId'] !== 'string' || typeof candidate['email'] !== 'string') {
        return null;
      }
      // `String(unknown)` on an object yields "[object Object]" — narrow first.
      const displayName = candidate['displayName'];
      return {
        userId: candidate['userId'],
        email: candidate['email'],
        displayName: typeof displayName === 'string' ? displayName : candidate['email'],
        avatarUrl: typeof candidate['avatarUrl'] === 'string' ? candidate['avatarUrl'] : null,
      };
    } catch {
      return null;
    }
  }
}

// ── Storage ─────────────────────────────────────────────────────────────────

/** Writes to `.homeos-storage/` (gitignored) and serves via a static route. */
export class LocalStorageProvider implements StorageProvider {
  readonly name = 'local';

  constructor(
    private readonly rootDir: string = path.resolve(process.cwd(), '.homeos-storage'),
    private readonly publicBaseUrl: string = '/api/storage',
  ) {}

  /** Reject traversal (`../`) and absolute keys before they touch the filesystem. */
  private resolveSafe(key: string): string {
    const normalized = path.normalize(key).replace(/^(\.\.[/\\])+/, '');
    const resolved = path.resolve(this.rootDir, normalized);
    if (!resolved.startsWith(path.resolve(this.rootDir) + path.sep)) {
      throw new Error(`Refusing to write outside the storage root: ${key}`);
    }
    return resolved;
  }

  async put(key: string, body: Uint8Array, contentType: string): Promise<StoredObject> {
    const target = this.resolveSafe(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body);
    return {
      key,
      url: `${this.publicBaseUrl}/${key}`,
      sizeBytes: body.byteLength,
      contentType,
    };
  }

  async signedUrl(key: string, expiresInSeconds: number): Promise<string> {
    // No real signing locally; the expiry is echoed so callers can assert on it.
    const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
    return `${this.publicBaseUrl}/${key}?expires=${expiresAt}`;
  }

  async remove(key: string): Promise<void> {
    await rm(this.resolveSafe(key), { force: true });
  }
}

// ── Payments ────────────────────────────────────────────────────────────────

/** Short-circuits checkout to a local success page. No card, no network. */
export class LocalPaymentsProvider implements PaymentsProvider {
  readonly name = 'local';

  async createCheckoutSession(input: {
    familyId: string;
    plan: 'PRO' | 'FAMILY_PLUS';
    successUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutSession> {
    const id = `cs_local_${randomUUID()}`;
    const url = new URL(input.successUrl);
    url.searchParams.set('session_id', id);
    url.searchParams.set('plan', input.plan);
    url.searchParams.set('simulated', 'true');
    return { id, url: url.toString() };
  }

  async parseWebhook(
    rawBody: string,
    signature: string,
  ): Promise<{ type: string; data: unknown } | null> {
    if (signature !== 'local') return null;
    try {
      const parsed: unknown = JSON.parse(rawBody);
      if (typeof parsed !== 'object' || parsed === null) return null;
      const event = parsed as Record<string, unknown>;
      if (typeof event['type'] !== 'string') return null;
      return { type: event['type'], data: event['data'] ?? null };
    } catch {
      return null;
    }
  }
}

// ── AI ──────────────────────────────────────────────────────────────────────

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/**
 * Deterministic heuristics standing in for a language model.
 *
 * Same interface, same suggestion shape, no API key. Useful beyond dev: it is
 * the fallback when the real provider is rate-limited or down, so the AI panel
 * degrades instead of disappearing.
 */
export class LocalAiProvider implements AiProvider {
  readonly name = 'local';

  async suggest(snapshot: HouseholdSnapshot): Promise<SuggestionDraft[]> {
    const drafts: SuggestionDraft[] = [];
    const dayIndex = new Date(`${snapshot.today}T12:00:00Z`).getUTCDay();
    const dayName = WEEKDAYS[dayIndex] ?? 'Monday';

    const hasChore = (needle: string): boolean =>
      snapshot.recentChoreTitles.some((title) => title.toLowerCase().includes(needle));

    if (!hasChore('trash') && !hasChore('recycl')) {
      drafts.push({
        kind: 'RECURRING_CHORE',
        title: 'Take the bins out the night before collection',
        rationale:
          'No recurring rubbish or recycling chore exists. Most councils collect weekly, so a standing reminder the evening before avoids the morning scramble.',
        confidence: 0.62,
        payload: {
          title: 'Take out the bins',
          points: 10,
          recurrence: { frequency: 'WEEKLY', daysOfWeek: [2], timeOfDay: '19:00' },
        },
      });
    }

    if (snapshot.recentGroceryItems.length > 0 && dayName === 'Thursday') {
      drafts.push({
        kind: 'SHOPPING_LIST',
        title: 'Start this weekend’s shopping list',
        rationale: `Groceries were last added around a ${dayName}. Drafting the list now gives the family two days to add to it before the shop.`,
        confidence: 0.55,
        payload: { suggestedItems: snapshot.recentGroceryItems.slice(0, 8) },
      });
    }

    if (snapshot.upcomingBillNames.length >= 3) {
      drafts.push({
        kind: 'BILL_REMINDER',
        title: `${snapshot.upcomingBillNames.length} bills fall due soon`,
        rationale: `${snapshot.upcomingBillNames.slice(0, 3).join(', ')} are all approaching. Grouping the reminders into one weekly review beats five separate notifications.`,
        confidence: 0.71,
        payload: { billNames: [...snapshot.upcomingBillNames] },
      });
    }

    drafts.push({
      kind: 'MAINTENANCE',
      title: 'Test the smoke alarms',
      rationale:
        'Household maintenance nobody schedules. A monthly test takes two minutes and is the highest-value recurring task in any home.',
      confidence: 0.48,
      payload: {
        title: 'Test smoke alarms',
        points: 15,
        recurrence: { frequency: 'MONTHLY', dayOfMonth: 1, timeOfDay: '10:00' },
      },
    });

    return drafts;
  }

  async ask(snapshot: HouseholdSnapshot, question: string): Promise<string> {
    const normalized = question.toLowerCase();

    if (normalized.includes('today') || normalized.includes('need')) {
      if (snapshot.recentChoreTitles.length === 0) {
        return `Nothing is scheduled for ${snapshot.today}. The ${snapshot.familyName} household has no active chores — a good moment to set some up.`;
      }
      const list = snapshot.recentChoreTitles
        .slice(0, 5)
        .map((t) => `• ${t}`)
        .join('\n');
      return `Here's what's outstanding for ${snapshot.today}:\n${list}`;
    }

    if (normalized.includes('bill')) {
      return snapshot.upcomingBillNames.length > 0
        ? `Coming up: ${snapshot.upcomingBillNames.join(', ')}.`
        : 'No bills are due in the near term.';
    }

    return `I can answer questions about chores, bills, groceries and the calendar for ${snapshot.familyName}. Connect a real model by setting HOMEOS_AI_PROVIDER=openai or anthropic.`;
  }
}

// ── Push ────────────────────────────────────────────────────────────────────

export interface SentPush extends PushMessage {
  readonly sentAt: string;
}

/** Records to memory and logs. Exposed so tests can assert on what was "sent". */
export class LocalPushProvider implements PushProvider {
  readonly name = 'local';
  private readonly outbox: SentPush[] = [];

  async send(message: PushMessage): Promise<PushReceipt> {
    this.outbox.push({ ...message, sentAt: new Date().toISOString() });

    if (process.env['NODE_ENV'] !== 'test') {
      console.info(
        `[push:local] "${message.title}" → ${message.deviceTokens.length} device(s)` +
          (message.deepLink ? ` (${message.deepLink})` : ''),
      );
    }

    // Tokens shaped like "invalid-*" simulate the prune path.
    const invalidTokens = message.deviceTokens.filter((t) => t.startsWith('invalid-'));
    return {
      delivered: message.deviceTokens.length - invalidTokens.length,
      failed: invalidTokens.length,
      invalidTokens,
    };
  }

  /** Test/debug affordance — the messages this provider has accepted. */
  sent(): readonly SentPush[] {
    return this.outbox;
  }
}
