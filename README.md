<div align="center">

# HomeOS

**The operating system for your household.**

One place for chores, bills, schedules and everything your home needs.

[![CI](https://github.com/your-org/homeos/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/homeos/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](./tsconfig.base.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg)](./LICENSE)

</div>

---

## What this is

A production-shaped monorepo for a family management SaaS: a marketing site, a REST API, a mobile app, and the shared domain layer all three sit on. It is built the way a small team would build it — strict types end to end, one source of truth for the domain model, ports and adapters at every external boundary, and 45 tests pointed at the logic that would actually hurt if it broke.

**It runs on a fresh clone with zero API keys.** Every external service (auth, storage, payments, AI, push) sits behind an interface with a working local implementation. You supply a key only for the vendor you actually want.

## Status — read this first

This repository is honest about what exists.

| Area                                          | State                                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Monorepo, tooling, CI                         | ✅ Complete. `build`, `lint`, `typecheck`, `test`, `format:check` all pass.                                  |
| Domain model (`@homeos/types`)                | ✅ Complete. Every entity, Zod-first.                                                                        |
| Recurrence engine, RBAC matrix, XP curve      | ✅ Complete. 38 unit tests, plus 7 on the API's guards.                                                      |
| Provider ports + local adapters               | ✅ Complete and working.                                                                                     |
| Prisma schema                                 | ✅ Complete — 26 models, 16 enums. Migrations not yet generated (needs a running Postgres).                  |
| Marketing site                                | ✅ Complete. Static-prerendered, dark mode, reduced-motion aware.                                            |
| NestJS API                                    | 🟡 Chores + Bills modules, guards, filters, OpenAPI. Family/calendar/grocery/AI modules not written.         |
| Expo app                                      | 🟡 One screen, proving the shared RBAC matrix drives mobile too. Not wired to the API.                       |
| Clerk / Supabase / Stripe / FCM adapters      | 🟡 Interfaces defined, adapters stubbed. Each throws a `PROVIDER_UNAVAILABLE` naming the package to install. |
| OpenAI / Anthropic adapters                   | ✅ Fully implemented (direct HTTP, no SDK). Needs a key.                                                     |
| Authed product UI, gamification UI, analytics | ❌ Not built.                                                                                                |

The AI assistant on the landing page is a canned transcript — the exact strings `LocalAiProvider` produces. The testimonials are labelled as composites, because HomeOS has no customers.

---

## Architecture

```mermaid
flowchart TB
    subgraph apps["apps/"]
        web["web<br/><i>Next.js 15 · App Router</i>"]
        mobile["mobile<br/><i>Expo · React Native</i>"]
        api["backend<br/><i>NestJS 11</i>"]
    end

    subgraph packages["packages/"]
        ui["ui<br/><i>tokens · primitives · motion</i>"]
        types["types<br/><i>Zod schemas → TS types</i>"]
        shared["shared<br/><i>recurrence · RBAC · ports</i>"]
        db["db<br/><i>Prisma client + schema</i>"]
    end

    subgraph vendors["External (swappable)"]
        clerk["Clerk<br/><i>or local</i>"]
        supa["Supabase<br/><i>or local FS</i>"]
        stripe["Stripe<br/><i>or local</i>"]
        ai["OpenAI / Anthropic<br/><i>or heuristics</i>"]
        fcm["FCM<br/><i>or console</i>"]
    end

    web --> ui
    web --> types
    mobile -.->|"subpath import,<br/>no node: builtins"| shared
    mobile --> types
    api --> shared
    api --> db
    api --> types
    shared --> types
    db --> types

    api --> clerk & supa & stripe & ai & fcm

    postgres[("PostgreSQL 16")]
    db --> postgres
```

Three rules hold the shape together:

1. **The domain model has exactly one definition.** `@homeos/types` declares every shape as a Zod schema; the TypeScript type is `z.infer` of it. The same declaration validates a NestJS request body, a Next.js form, and an Expo payload. There is no hand-written interface to drift.

2. **Nothing names a vendor except the composition root.** Application code depends on `AuthProvider`, `StorageProvider`, `PaymentsProvider`, `AiProvider`, `PushProvider`. `createProviders()` reads five env vars and picks implementations. That is why the app boots with no keys, and why swapping Stripe for Paddle is one file.

3. **Authorization is a capability matrix, not a role check.** Guards ask `can(role, 'bill:read')`, never `role === 'PARENT'`. The matrix is exhaustive by construction — `Record<Capability, …>` fails to compile if a capability goes unlisted. The Expo app imports the same function, so mobile cannot disagree with the API about who may see the bills.

---

## Data model

```mermaid
erDiagram
    User ||--o{ Membership : "belongs to families via"
    Family ||--o{ Membership : has
    Family ||--o{ Invite : issues
    Family ||--|| Subscription : has

    Membership ||--o{ ChoreAssignee : "is in rotation pool"
    Membership ||--o{ XpEntry : earns
    Membership ||--o{ UnlockedAchievement : unlocks
    Membership ||--o{ Task : owns
    Membership ||--o{ DeviceToken : registers

    Family ||--o{ Chore : defines
    Chore ||--|| RecurrenceRule : "repeats by"
    Chore ||--o{ ChoreAssignee : "assigned to"
    Chore ||--o{ ChoreInstance : "materialises into"
    ChoreInstance }o--o| Membership : "assigned to"

    Family ||--o{ Bill : tracks
    Bill ||--o| RecurrenceRule : "repeats by"
    Bill ||--o{ BillPayment : "settled by"

    Family ||--o{ CalendarEvent : schedules
    CalendarEvent ||--o{ EventAttendee : includes
    CalendarEvent ||--o| RecurrenceRule : "repeats by"

    Family ||--o{ GroceryList : keeps
    GroceryList ||--o{ GroceryItem : contains

    Family ||--o{ Announcement : posts
    Family ||--o{ ActivityEntry : logs
    Family ||--o{ AiSuggestion : receives
    Family ||--o{ Notification : sends

    Achievement ||--o{ UnlockedAchievement : "awarded as"
```

Four decisions worth defending:

- **`ChoreInstance` snapshots `title` and `points` from its `Chore`.** Editing a chore must not rewrite what a child already earned last month.
- **Money is `Int` minor units plus a currency column.** No `Float` ever touches a monetary value.
- **`XpEntry` is an append-only ledger; `Membership.xp` is a cached fold over it.** A bug in the cache is repairable by replay rather than by guesswork.
- **`RecurrenceRule` is a table, not a JSON blob.** The scheduler indexes on `frequency` and `until`.

---

## Quick start

**Requirements:** Node ≥ 20.11, pnpm 11 (via Corepack), Docker (for Postgres).

```bash
corepack enable            # provides pnpm; may need an elevated shell on Windows
pnpm install
cp .env.example .env       # works as-is: every provider defaults to "local"

pnpm db:up                 # Postgres 16 in Docker
pnpm db:migrate            # create the schema
pnpm db:seed               # a believable household

pnpm dev                   # web :3000 · api :3333 · docs :3333/api/docs
pnpm dev:mobile            # Expo, separately — its TUI wants its own terminal
```

No Docker? Point `DATABASE_URL` at any Postgres 14+ and skip `pnpm db:up` — the schema uses nothing version-specific. Create the role and database first:

```sql
CREATE ROLE homeos WITH LOGIN PASSWORD 'homeos';
CREATE DATABASE homeos OWNER homeos;
```

The **marketing site needs no database at all** — `pnpm --filter @homeos/web dev` is enough.

If the API dies at boot, the error names the cause: `P1001` means nothing is listening, `P1000` means the credentials are wrong, `P1003` means the database does not exist.

### Going to production

Flip one env var per service. Each non-local provider fails fast at boot if its keys are missing, rather than at 3am on the first request that touches it.

```bash
HOMEOS_AUTH_PROVIDER=clerk        # requires CLERK_SECRET_KEY
HOMEOS_STORAGE_PROVIDER=supabase  # requires SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
HOMEOS_PAYMENTS_PROVIDER=stripe   # requires STRIPE_SECRET_KEY
HOMEOS_AI_PROVIDER=anthropic      # requires ANTHROPIC_API_KEY  (openai also implemented)
HOMEOS_PUSH_PROVIDER=fcm          # requires FCM_PROJECT_ID, FCM_CLIENT_EMAIL, FCM_PRIVATE_KEY
```

The Clerk, Supabase, Stripe and FCM adapters are declared but **not implemented** — each throws a `PROVIDER_UNAVAILABLE` error naming the package to install and the file to finish. The two AI adapters are complete and speak HTTP directly, so they need a key but no SDK.

---

## Workspace layout

```
homeos/
├── apps/
│   ├── web/        Next.js 15 · marketing site · static-prerendered
│   ├── mobile/     Expo · React Native · one screen
│   └── backend/    NestJS 11 · REST · OpenAPI at /api/docs
├── packages/
│   ├── ui/         Design tokens + primitives. Source-only, transpiled by Next.
│   ├── types/      Zod schemas. One runtime dep. Imports nothing.
│   ├── shared/     Recurrence engine, RBAC matrix, provider ports + adapters.
│   └── db/         Prisma schema, client singleton, seed.
├── .github/workflows/ci.yml
├── docker-compose.yml
└── turbo.json
```

`@homeos/shared`'s root barrel is **Node-only** — the local adapters reach for `node:fs`. React Native imports the pure modules through subpaths:

```ts
import { can } from '@homeos/shared/authorization'; // ✅ isomorphic
import { can } from '@homeos/shared'; // ❌ drags in node:fs, Metro dies
```

---

## Engineering notes

Things a reviewer might otherwise assume were accidents.

**Strict means strict.** `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`. All of them found real bugs during the build. Type-aware ESLint is on, because `no-floating-promises` catches more than the entire stylistic ruleset combined.

**Emit and typecheck use separate tsconfigs.** `tsc -p tsconfig.json --noEmit` and `tsc -p tsconfig.json` share one `.tsbuildinfo` under `incremental`. Whichever runs first wins — after a typecheck, the build sees an up-to-date fingerprint, writes nothing, and exits `0`. A green build with no `dist/`. Hence `tsconfig.build.json` everywhere that emits.

**One React across the monorepo.** Expo pins its own `@types/react`; two copies make TypeScript treat the two `ReactNode` declarations as unrelated types, and the error surfaces three packages away as _"`Button` cannot be used as a JSX component"_. `pnpm-workspace.yaml` pins it with `overrides`.

**The recurrence engine is pure and idempotent.** `generateOccurrences(rule, window)` is a function of its arguments alone. `ChoreInstance` is uniquely indexed on `(choreId, dueAt)` and the scheduler inserts with `skipDuplicates`, so a replayed cron run — or two running at once — creates nothing new and resets no child's progress. Monthly rules clamp: a "31st" chore fires on the 30th in April and the 28th in February. There are tests for all of it, including the leap year.

**Every animation is gated on `prefers-reduced-motion`.** Elements render at their final state, not at a faster animation. Vestibular disorders are not a preference for "less bouncy".

**Bills are locked at the class, not the method.** `@RequireCapability('bill:read')` sits on `BillsController` so a route added tomorrow is denied by default. Securing each method individually is how one gets forgotten.

**`familyId` is in every tenant-scoped `WHERE`, never trusted from the body.** The `X-Family-Id` header is untrusted input; the guard resolves it to a `Membership` row or 403s. A bill create that accepted `familyId` from JSON would let a parent of family A write into family B.

---

## Commands

| Command                                     | Does                                        |
| ------------------------------------------- | ------------------------------------------- |
| `pnpm dev`                                  | Everything, in parallel, watching.          |
| `pnpm build`                                | Turbo build, content-cached.                |
| `pnpm typecheck`                            | `tsc --noEmit` across all seven workspaces. |
| `pnpm lint`                                 | Type-aware ESLint.                          |
| `pnpm test`                                 | Vitest.                                     |
| `pnpm format`                               | Prettier, with Tailwind class sorting.      |
| `pnpm db:up` / `db:down`                    | Postgres in Docker.                         |
| `pnpm db:migrate` / `db:seed` / `db:studio` | Prisma.                                     |

---

## Roadmap

**Next** — Family + invite modules (QR / link / email), authed dashboard, chore approval UI, calendar with drag-and-drop, Clerk adapter.

**Then** — Gamification UI (XP, levels, streaks, leaderboards), analytics dashboards, real-time sync, offline support, push notifications, Stripe checkout.

**Later** — AI meal planner, receipt scanner, expense splitting, smart-home integration, Apple Watch, household maintenance reminders.

---

## License

MIT. See [LICENSE](./LICENSE).
