import { Global, Module, type Provider } from '@nestjs/common';
import { createProviders, describeProviders, type Providers } from '@homeos/shared';

/**
 * Injection tokens.
 *
 * Strings rather than classes: the concrete implementation is chosen at runtime
 * from the environment, so there is no class to inject by.
 */
export const AUTH_PROVIDER = Symbol('AUTH_PROVIDER');
export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');
export const PAYMENTS_PROVIDER = Symbol('PAYMENTS_PROVIDER');
export const AI_PROVIDER = Symbol('AI_PROVIDER');
export const PUSH_PROVIDER = Symbol('PUSH_PROVIDER');

/**
 * Resolved once, at boot. `createProviders` throws if a selected vendor is
 * missing its keys, so the process dies at startup rather than on the first
 * request that happens to touch Stripe.
 */
const providers: Providers = createProviders();

const bind = (token: symbol, value: unknown): Provider => ({ provide: token, useValue: value });

@Global()
@Module({
  providers: [
    bind(AUTH_PROVIDER, providers.auth),
    bind(STORAGE_PROVIDER, providers.storage),
    bind(PAYMENTS_PROVIDER, providers.payments),
    bind(AI_PROVIDER, providers.ai),
    bind(PUSH_PROVIDER, providers.push),
  ],
  exports: [AUTH_PROVIDER, STORAGE_PROVIDER, PAYMENTS_PROVIDER, AI_PROVIDER, PUSH_PROVIDER],
})
export class ProvidersModule {
  static describe(): string {
    return describeProviders(providers);
  }
}
