import { z } from 'zod';

/**
 * Environment parsing.
 *
 * Fails loudly at boot rather than silently at 3am: if `HOMEOS_AI_PROVIDER=openai`
 * but `OPENAI_API_KEY` is missing, the process refuses to start. Each provider
 * defaults to `local`, so a fresh clone with no `.env` at all still boots.
 */

const providerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  HOMEOS_AUTH_PROVIDER: z.enum(['local', 'clerk']).default('local'),
  HOMEOS_STORAGE_PROVIDER: z.enum(['local', 'supabase']).default('local'),
  HOMEOS_PAYMENTS_PROVIDER: z.enum(['local', 'stripe']).default('local'),
  HOMEOS_AI_PROVIDER: z.enum(['local', 'openai', 'anthropic']).default('local'),
  HOMEOS_PUSH_PROVIDER: z.enum(['local', 'fcm']).default('local'),

  CLERK_SECRET_KEY: z.string().optional(),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_STORAGE_BUCKET: z.string().default('homeos'),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  FCM_PROJECT_ID: z.string().optional(),
  FCM_CLIENT_EMAIL: z.string().optional(),
  FCM_PRIVATE_KEY: z.string().optional(),
});

export type ProviderEnv = z.infer<typeof providerEnvSchema>;

/** Which env vars each non-local provider cannot run without. */
const requiredKeys: Record<string, readonly (keyof ProviderEnv)[]> = {
  clerk: ['CLERK_SECRET_KEY'],
  supabase: ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'],
  stripe: ['STRIPE_SECRET_KEY'],
  openai: ['OPENAI_API_KEY'],
  anthropic: ['ANTHROPIC_API_KEY'],
  fcm: ['FCM_PROJECT_ID', 'FCM_CLIENT_EMAIL', 'FCM_PRIVATE_KEY'],
};

export const parseProviderEnv = (source: NodeJS.ProcessEnv = process.env): ProviderEnv => {
  const parsed = providerEnvSchema.safeParse(source);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment:\n${detail}`);
  }

  const env = parsed.data;
  const selected = [
    env.HOMEOS_AUTH_PROVIDER,
    env.HOMEOS_STORAGE_PROVIDER,
    env.HOMEOS_PAYMENTS_PROVIDER,
    env.HOMEOS_AI_PROVIDER,
    env.HOMEOS_PUSH_PROVIDER,
  ];

  const missing: string[] = [];
  for (const provider of selected) {
    if (provider === 'local') continue;
    for (const key of requiredKeys[provider] ?? []) {
      if (!env[key]) missing.push(`${key} (required by ${provider})`);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables:\n${missing.map((m) => `  ${m}`).join('\n')}\n\n` +
        `Either supply them, or set the corresponding HOMEOS_*_PROVIDER back to "local".`,
    );
  }

  return env;
};
