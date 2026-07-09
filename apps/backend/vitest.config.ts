import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  esbuild: {
    // NestJS decorators need to survive transpilation.
    target: 'es2022',
  },
});
