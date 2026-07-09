// Must precede every other import: ProvidersModule reads process.env at
// module-evaluation time. See load-env.ts.
import './load-env';
import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { HomeOsExceptionFilter } from './common/http';
import { ProvidersModule } from './common/providers.module';

const logger = new Logger('Bootstrap');

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  /**
   * Stamp every response with a request id before anything else runs, so the
   * exception filter can hand a client the exact token to quote back to support
   * and we can grep it out of the logs.
   */
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('x-request-id', randomUUID());
    next();
  });

  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HomeOsExceptionFilter());

  app.enableCors({
    origin: process.env['NEXT_PUBLIC_APP_URL'] ?? 'http://localhost:3000',
    credentials: true,
  });

  // Docs are for developers, not for the internet.
  if (process.env['NODE_ENV'] !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('HomeOS API')
      .setDescription('The household operating system.')
      .setVersion('0.1.0')
      .addBearerAuth()
      .addGlobalParameters({
        name: 'X-Family-Id',
        in: 'header',
        required: true,
        description: 'The family the request acts within. Verified against your memberships.',
      })
      .build();

    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
  }

  // Kubernetes/Railway send SIGTERM; without this, in-flight requests are cut off.
  app.enableShutdownHooks();

  const port = Number(process.env['PORT'] ?? 3333);
  await app.listen(port);

  logger.log(`HomeOS API listening on :${port}`);
  logger.log(`Providers → ${ProvidersModule.describe()}`);
}

/**
 * Fail loudly but *legibly*.
 *
 * Prisma's initialisation errors arrive wrapped in several kilobytes of minified
 * engine stack; the one line that matters is the error code. Catching here means
 * an operator sees "the database refused you, here is the URL we tried" rather
 * than a wall of bundled JavaScript.
 */
const FATAL_HINTS: Record<string, string> = {
  P1000: 'The database rejected the credentials in DATABASE_URL.',
  P1001: 'No database is reachable at DATABASE_URL. Is Postgres running? Try `pnpm db:up`.',
  P1003: 'The database named in DATABASE_URL does not exist. Try `pnpm db:migrate`.',
};

bootstrap().catch((error: unknown) => {
  const code =
    typeof error === 'object' && error !== null && 'errorCode' in error
      ? String((error as { errorCode: unknown }).errorCode)
      : undefined;

  const hint = code ? FATAL_HINTS[code] : undefined;
  const message = error instanceof Error ? error.message.split('\n')[0] : String(error);

  logger.error(`HomeOS API failed to start: ${message ?? 'unknown error'}`);
  if (hint) logger.error(hint);
  if (code) logger.error(`Prisma error code: ${code}`);

  process.exit(1);
});
