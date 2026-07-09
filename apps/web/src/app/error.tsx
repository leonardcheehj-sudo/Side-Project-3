'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Button, Container } from '@homeos/ui';

/**
 * Route-level error boundary.
 *
 * `error.digest` is the only safe identifier to surface: in production Next
 * strips the message and stack from the client payload, and echoing a raw error
 * back to a visitor is how stack traces end up in screenshots on the internet.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Replace with Sentry.captureException(error) once error monitoring is wired.
    console.error('Unhandled route error', error);
  }, [error]);

  return (
    <Container className="flex min-h-dvh flex-col items-center justify-center text-center">
      <p className="text-eyebrow text-ink-muted uppercase">Something broke</p>

      <h1 className="text-display-sm text-ink mt-6 text-balance">
        That is on us,
        <br />
        <span className="text-ink-subtle">not on you.</span>
      </h1>

      <p className="text-ink-muted mt-6 max-w-md text-pretty">
        The page failed to render. The error has been logged. Trying again often works — the
        underlying request may simply have timed out.
      </p>

      <div className="mt-10 flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" asChild>
          <Link href="/">Back to home</Link>
        </Button>
      </div>

      {error.digest ? (
        <p className="text-ink-subtle mt-10 font-mono text-xs">Reference: {error.digest}</p>
      ) : null}
    </Container>
  );
}
