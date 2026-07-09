/**
 * @homeos/types — the single source of truth for HomeOS's domain model.
 *
 * Every shape is a Zod schema first and a TypeScript type second (`z.infer`),
 * so the same definition validates an HTTP body in NestJS, a form in Next.js,
 * and a payload in the Expo app. There is no second, hand-written interface to
 * drift out of sync.
 *
 * This package has exactly one runtime dependency (zod) and imports nothing
 * from React, Next, Nest, or Prisma — it must stay portable to every surface.
 */

export * from './primitives';
export * from './enums';
export * from './family';
export * from './chores';
export * from './money';
export * from './household';
export * from './gamification';
export * from './events';
export * from './api';
