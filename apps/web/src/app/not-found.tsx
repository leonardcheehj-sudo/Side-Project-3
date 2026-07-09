import Link from 'next/link';
import { Button, Container } from '@homeos/ui';

export default function NotFound() {
  return (
    <Container className="flex min-h-dvh flex-col items-center justify-center text-center">
      <p className="tabular text-display-md text-ink-subtle">404</p>

      <h1 className="text-display-sm text-ink mt-4 text-balance">Nothing lives here</h1>

      <p className="text-ink-muted mt-6 max-w-md text-pretty">
        The page you were after has moved, or never existed. Either way, the household is still
        running.
      </p>

      <Button asChild className="mt-10">
        <Link href="/">Back to home</Link>
      </Button>
    </Container>
  );
}
