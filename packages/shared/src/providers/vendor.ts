import { HomeOsError } from '@homeos/types';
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
 * Vendor adapters.
 *
 * The two AI adapters are fully implemented — they speak HTTP directly, so they
 * need an API key but no SDK. The remaining four (Clerk, Supabase, Stripe, FCM)
 * cannot be implemented without their SDKs on disk; each throws a
 * `PROVIDER_UNAVAILABLE` error naming the package to install and the file to
 * finish. They exist so the composition root is complete and the seams are
 * obvious, not to pretend the integration is done.
 */

const notWired = (vendor: string, install: string): HomeOsError =>
  new HomeOsError(
    'PROVIDER_UNAVAILABLE',
    `The ${vendor} adapter is not wired up yet. Run \`${install}\`, then implement ` +
      `the corresponding class in packages/shared/src/providers/vendor.ts. ` +
      `Until then, keep the matching HOMEOS_*_PROVIDER set to "local".`,
  );

// ── AI: OpenAI (implemented) ────────────────────────────────────────────────

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
}

const buildPrompt = (snapshot: HouseholdSnapshot): string =>
  [
    `Household: ${snapshot.familyName} (timezone ${snapshot.timeZone}), today is ${snapshot.today}.`,
    `Members: ${snapshot.members.map((m) => `${m.nickname} (${m.role})`).join(', ') || 'none'}.`,
    `Recent chores: ${snapshot.recentChoreTitles.join(', ') || 'none'}.`,
    `Upcoming bills: ${snapshot.upcomingBillNames.join(', ') || 'none'}.`,
    `Recent groceries: ${snapshot.recentGroceryItems.join(', ') || 'none'}.`,
  ].join('\n');

const SUGGESTION_SYSTEM_PROMPT =
  'You are the household assistant inside HomeOS. Propose helpful, concrete, ' +
  'low-effort household suggestions. Reply with ONLY a JSON array, no prose, no code fence. ' +
  'Each element: {"kind": one of RECURRING_CHORE|SHOPPING_LIST|CALENDAR_EVENT|BILL_REMINDER|MAINTENANCE, ' +
  '"title": string, "rationale": string, "confidence": number between 0 and 1, "payload": object}. ' +
  'Never invent bills, people, or events that were not provided. Return at most 5 suggestions.';

/**
 * Coerce model output into `SuggestionDraft[]`.
 * A model can and will return prose, a fenced block, or a malformed element —
 * every one of those degrades to an empty list rather than crashing the panel.
 */
const parseSuggestions = (raw: string): SuggestionDraft[] => {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = (fenced?.[1] ?? raw).trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const kinds = new Set([
    'RECURRING_CHORE',
    'SHOPPING_LIST',
    'CALENDAR_EVENT',
    'BILL_REMINDER',
    'MAINTENANCE',
  ]);

  return parsed.flatMap((element): SuggestionDraft[] => {
    if (typeof element !== 'object' || element === null) return [];
    const item = element as Record<string, unknown>;
    const kind = item['kind'];
    if (typeof kind !== 'string' || !kinds.has(kind)) return [];
    if (typeof item['title'] !== 'string' || typeof item['rationale'] !== 'string') return [];

    const confidence = typeof item['confidence'] === 'number' ? item['confidence'] : 0.5;
    const payload =
      typeof item['payload'] === 'object' && item['payload'] !== null
        ? (item['payload'] as Record<string, unknown>)
        : {};

    return [
      {
        kind: kind as SuggestionDraft['kind'],
        title: item['title'].slice(0, 160),
        rationale: item['rationale'].slice(0, 500),
        confidence: Math.min(1, Math.max(0, confidence)),
        payload,
      },
    ];
  });
};

export class OpenAiProvider implements AiProvider {
  readonly name = 'openai';

  constructor(
    private readonly apiKey: string,
    private readonly model = process.env['OPENAI_MODEL'] ?? 'gpt-4o-mini',
  ) {}

  private async complete(system: string, user: string): Promise<string> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 1024,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });

    if (!response.ok) {
      throw new HomeOsError(
        'PROVIDER_UNAVAILABLE',
        `OpenAI returned ${response.status}: ${await response.text()}`,
      );
    }

    const body = (await response.json()) as ChatCompletionResponse;
    return body.choices?.[0]?.message?.content ?? '';
  }

  async suggest(snapshot: HouseholdSnapshot): Promise<SuggestionDraft[]> {
    return parseSuggestions(await this.complete(SUGGESTION_SYSTEM_PROMPT, buildPrompt(snapshot)));
  }

  async ask(snapshot: HouseholdSnapshot, question: string): Promise<string> {
    return this.complete(
      'You are the household assistant inside HomeOS. Answer in two sentences or fewer, ' +
        'using only the household context supplied. If the context does not contain the answer, say so.',
      `${buildPrompt(snapshot)}\n\nQuestion: ${question}`,
    );
  }
}

// ── AI: Anthropic (implemented) ─────────────────────────────────────────────

interface AnthropicMessageResponse {
  content?: Array<{ type?: string; text?: string }>;
}

export class AnthropicProvider implements AiProvider {
  readonly name = 'anthropic';

  constructor(
    private readonly apiKey: string,
    private readonly model = process.env['ANTHROPIC_MODEL'] ?? 'claude-sonnet-5',
  ) {}

  private async complete(system: string, user: string): Promise<string> {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 1024,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });

    if (!response.ok) {
      throw new HomeOsError(
        'PROVIDER_UNAVAILABLE',
        `Anthropic returned ${response.status}: ${await response.text()}`,
      );
    }

    const body = (await response.json()) as AnthropicMessageResponse;
    return (body.content ?? [])
      .filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('');
  }

  async suggest(snapshot: HouseholdSnapshot): Promise<SuggestionDraft[]> {
    return parseSuggestions(await this.complete(SUGGESTION_SYSTEM_PROMPT, buildPrompt(snapshot)));
  }

  async ask(snapshot: HouseholdSnapshot, question: string): Promise<string> {
    return this.complete(
      'You are the household assistant inside HomeOS. Answer in two sentences or fewer, ' +
        'using only the household context supplied. If the context does not contain the answer, say so.',
      `${buildPrompt(snapshot)}\n\nQuestion: ${question}`,
    );
  }
}

// ── Not yet wired ───────────────────────────────────────────────────────────

export class ClerkAuthProvider implements AuthProvider {
  readonly name = 'clerk';
  // Implementation: `import { verifyToken } from '@clerk/backend'`, then map the
  // JWT claims (sub, email, name, image_url) onto AuthenticatedPrincipal.
  async verify(_credential: string): Promise<AuthenticatedPrincipal | null> {
    throw notWired('Clerk', 'pnpm add @clerk/backend --filter @homeos/shared');
  }
}

export class SupabaseStorageProvider implements StorageProvider {
  readonly name = 'supabase';
  async put(_key: string, _body: Uint8Array, _contentType: string): Promise<StoredObject> {
    throw notWired('Supabase Storage', 'pnpm add @supabase/supabase-js --filter @homeos/shared');
  }
  async signedUrl(_key: string, _expiresInSeconds: number): Promise<string> {
    throw notWired('Supabase Storage', 'pnpm add @supabase/supabase-js --filter @homeos/shared');
  }
  async remove(_key: string): Promise<void> {
    throw notWired('Supabase Storage', 'pnpm add @supabase/supabase-js --filter @homeos/shared');
  }
}

export class StripePaymentsProvider implements PaymentsProvider {
  readonly name = 'stripe';
  async createCheckoutSession(_input: {
    familyId: string;
    plan: 'PRO' | 'FAMILY_PLUS';
    successUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutSession> {
    throw notWired('Stripe', 'pnpm add stripe --filter @homeos/shared');
  }
  async parseWebhook(
    _rawBody: string,
    _signature: string,
  ): Promise<{ type: string; data: unknown } | null> {
    throw notWired('Stripe', 'pnpm add stripe --filter @homeos/shared');
  }
}

export class FcmPushProvider implements PushProvider {
  readonly name = 'fcm';
  async send(_message: PushMessage): Promise<PushReceipt> {
    throw notWired('Firebase Cloud Messaging', 'pnpm add firebase-admin --filter @homeos/shared');
  }
}
