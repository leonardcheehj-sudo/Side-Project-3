/**
 * @homeos/shared — framework-agnostic application logic.
 *
 * Two things live here and nothing else:
 *
 *   1. Pure domain logic that must behave identically on the server, in the
 *      browser (for optimistic updates), and in the Expo app — the recurrence
 *      engine and the authorization matrix.
 *
 *   2. The ports-and-adapters layer for every external service, plus the
 *      composition root that picks an implementation from the environment.
 *
 * Nothing here imports React, Next, or Nest.
 *
 * ⚠ THIS BARREL IS NODE-ONLY. The local adapters reach for `node:fs` and
 * `node:crypto`, which Metro cannot resolve. React Native must import the pure
 * modules through their subpaths instead:
 *
 *     import { can } from '@homeos/shared/authorization';   // ✅ isomorphic
 *     import { can } from '@homeos/shared';                 // ❌ drags in node:fs
 */

export * from './env';
export * from './recurrence';
export * from './authorization';
export * from './providers/contracts';
export * from './providers/local';
export * from './providers/vendor';
export * from './providers/registry';
