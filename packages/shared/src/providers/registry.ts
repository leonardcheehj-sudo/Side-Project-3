import { parseProviderEnv, type ProviderEnv } from '../env';
import type {
  AiProvider,
  AuthProvider,
  PaymentsProvider,
  Providers,
  PushProvider,
  StorageProvider,
} from './contracts';
import {
  LocalAiProvider,
  LocalAuthProvider,
  LocalPaymentsProvider,
  LocalPushProvider,
  LocalStorageProvider,
} from './local';
import {
  AnthropicProvider,
  ClerkAuthProvider,
  FcmPushProvider,
  OpenAiProvider,
  StripePaymentsProvider,
  SupabaseStorageProvider,
} from './vendor';

/**
 * The composition root.
 *
 * Nothing else in the codebase names a vendor. Swap an implementation by
 * changing one env var; every consumer keeps depending on the interface.
 * `parseProviderEnv` has already guaranteed the required keys exist, so the
 * non-null assertions below are load-bearing rather than lazy.
 */

const selectAuth = (env: ProviderEnv): AuthProvider =>
  env.HOMEOS_AUTH_PROVIDER === 'clerk' ? new ClerkAuthProvider() : new LocalAuthProvider();

const selectStorage = (env: ProviderEnv): StorageProvider =>
  env.HOMEOS_STORAGE_PROVIDER === 'supabase'
    ? new SupabaseStorageProvider()
    : new LocalStorageProvider();

const selectPayments = (env: ProviderEnv): PaymentsProvider =>
  env.HOMEOS_PAYMENTS_PROVIDER === 'stripe'
    ? new StripePaymentsProvider()
    : new LocalPaymentsProvider();

const selectAi = (env: ProviderEnv): AiProvider => {
  switch (env.HOMEOS_AI_PROVIDER) {
    case 'openai':
      return new OpenAiProvider(env.OPENAI_API_KEY as string);
    case 'anthropic':
      return new AnthropicProvider(env.ANTHROPIC_API_KEY as string);
    case 'local':
      return new LocalAiProvider();
  }
};

const selectPush = (env: ProviderEnv): PushProvider =>
  env.HOMEOS_PUSH_PROVIDER === 'fcm' ? new FcmPushProvider() : new LocalPushProvider();

export const createProviders = (source: NodeJS.ProcessEnv = process.env): Providers => {
  const env = parseProviderEnv(source);
  return {
    auth: selectAuth(env),
    storage: selectStorage(env),
    payments: selectPayments(env),
    ai: selectAi(env),
    push: selectPush(env),
  };
};

/** Human-readable summary, logged once at boot. */
export const describeProviders = (providers: Providers): string =>
  [
    `auth=${providers.auth.name}`,
    `storage=${providers.storage.name}`,
    `payments=${providers.payments.name}`,
    `ai=${providers.ai.name}`,
    `push=${providers.push.name}`,
  ].join(' ');
