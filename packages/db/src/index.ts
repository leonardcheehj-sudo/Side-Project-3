import { PrismaClient } from '@prisma/client';

export * from '@prisma/client';

/**
 * A single PrismaClient per process.
 *
 * Next.js dev-mode hot reload re-evaluates modules on every save; without the
 * global cache each reload would open a fresh connection pool and exhaust
 * Postgres's `max_connections` within a few minutes. In production the module is
 * evaluated once, so the global is never touched.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env['NODE_ENV'] === 'development' ? ['query', 'warn', 'error'] : ['warn', 'error'],
  });

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.prisma = prisma;
}
