import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

/**
 * Root ESLint config, flat format.
 *
 * Type-aware linting is deliberately ON (`projectService`) — without it, rules
 * like `no-floating-promises` and `no-misused-promises` cannot run, and those
 * two catch more real bugs than the entire stylistic ruleset combined.
 * Stylistic concerns belong to Prettier and are not duplicated here.
 */
export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/coverage/**',
      '**/*.config.mjs',
      '**/*.config.js',
      '**/*.config.ts',
      'packages/db/prisma/**',
      // apps/web owns its own flat config (it needs the Next.js plugin).
      'apps/web/**',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,

  {
    languageOptions: {
      globals: { ...globals.node, ...globals.es2023 },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // An unused `_arg` is intentional (interface conformance); an unused `arg` is a bug.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],

      // Async bugs. These are the reason type-aware linting is worth its cost.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',

      // `any` is a hole in the type system; requiring `unknown` forces a narrowing.
      '@typescript-eslint/no-explicit-any': 'error',

      // Noise in a codebase that uses discriminated unions and Zod heavily.
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: true },
      ],
      '@typescript-eslint/no-unnecessary-condition': 'off',

      /**
       * A port declares `Promise<T>`; an adapter is free to satisfy it
       * synchronously. `LocalStorageProvider.signedUrl` does no I/O and needs no
       * `await` — demanding one would mean adding a pointless microtask to every
       * local adapter to satisfy a linter.
       */
      '@typescript-eslint/require-await': 'off',

      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
    },
  },

  /**
   * NestJS.
   *
   * `@Module()`, `@Injectable()` and `@Controller()` are decorators on classes
   * that legitimately hold no instance members — that *is* the framework's
   * declaration syntax, not a code smell. And `HttpStatus` comparisons against a
   * numeric `getStatus()` are exactly what the Nest API hands you.
   */
  {
    files: ['apps/backend/**/*.ts'],
    rules: {
      '@typescript-eslint/no-extraneous-class': 'off',
      '@typescript-eslint/no-unsafe-enum-comparison': 'off',
    },
  },

  // Test files may reach for shortcuts the production code may not.
  {
    files: ['**/*.test.ts', '**/*.test.tsx'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
    },
  },
);
