import * as React from 'react';
import { cn } from '../lib/cn';

/**
 * Layout primitives.
 *
 * `Section` owns vertical rhythm so no page ever hand-picks a `py-` value.
 * The reference decks breathe: 128px between sections on desktop, 80px on
 * mobile — generous enough that the whitespace reads as deliberate.
 */

export const Container = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('mx-auto w-full max-w-6xl px-6 sm:px-8', className)} {...props} />
);

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  /** Removes the default top padding — for a section butting against the one above. */
  flush?: boolean;
}

export const Section = ({ className, flush = false, ...props }: SectionProps) => (
  <section className={cn(flush ? 'pb-20 sm:pb-32' : 'py-20 sm:py-32', className)} {...props} />
);

/** The small tracked-out label above a headline: "PERFORMANCE", "AUDIENCE". */
export const Eyebrow = ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('text-eyebrow text-ink-muted uppercase', className)} {...props} />
);

/**
 * The two-weight headline from the reference deck: a solid first line and a
 * muted second line, both at display scale with tight tracking.
 */
export const DisplayHeading = ({
  lead,
  trail,
  className,
  as: Component = 'h2',
}: {
  lead: React.ReactNode;
  trail?: React.ReactNode;
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
}) => (
  <Component
    className={cn('text-display-sm sm:text-display-md text-balance', 'text-ink', className)}
  >
    {lead}
    {trail ? (
      <>
        <br />
        <span className="text-ink-subtle">{trail}</span>
      </>
    ) : null}
  </Component>
);
