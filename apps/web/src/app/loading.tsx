import { Container } from '@homeos/ui';

/**
 * Skeleton, not a spinner.
 *
 * A spinner says "something is happening"; a skeleton says "*this* is happening,
 * and here is the shape it will take". It also stops the layout from jumping
 * when the real content arrives, which is what actually annoys people.
 */
const Shimmer = ({ className }: { className: string }) => (
  <div className={`rounded-card bg-surface-sunken animate-pulse ${className}`} aria-hidden="true" />
);

export default function Loading() {
  return (
    <Container className="py-24">
      <span className="sr-only" role="status">
        Loading
      </span>

      <div className="flex flex-col items-center gap-6">
        <Shimmer className="rounded-pill h-8 w-40" />
        <Shimmer className="h-20 w-full max-w-2xl" />
        <Shimmer className="rounded-pill h-6 w-full max-w-md" />
        <div className="mt-6 flex gap-3">
          <Shimmer className="rounded-pill h-14 w-40" />
          <Shimmer className="rounded-pill h-14 w-40" />
        </div>
      </div>

      <Shimmer className="rounded-card-lg mt-24 h-[28rem] w-full" />
    </Container>
  );
}
