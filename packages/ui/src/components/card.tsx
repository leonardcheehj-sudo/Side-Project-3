import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../lib/cn';

const cardVariants = cva(
  'relative overflow-hidden rounded-card transition-shadow duration-(--duration-base) ease-(--ease-out-expo)',
  {
    variants: {
      tone: {
        /** Default: sits on the page background, hairline border. */
        plain: 'border border-border bg-surface-raised text-ink',
        /** The light grey cards in the reference deck. */
        sunken: 'bg-surface-sunken text-ink',
        /** Inverted panel — the near-black sections. In dark mode it merely lifts. */
        inverse: 'bg-surface-inverse text-surface dark:bg-surface-raised dark:text-ink',
        accent: 'bg-accent text-accent-foreground',
        lilac: 'bg-lilac text-lilac-foreground',
      },
      size: {
        sm: 'p-6',
        md: 'p-8',
        lg: 'p-10 sm:p-12',
      },
      interactive: {
        true: 'hover:shadow-lift',
        false: '',
      },
    },
    defaultVariants: { tone: 'plain', size: 'md', interactive: false },
  },
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, tone, size, interactive, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(cardVariants({ tone, size, interactive }), className)}
      {...props}
    />
  ),
);
Card.displayName = 'Card';

export const CardLabel = ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('text-ink-muted text-sm', className)} {...props} />
);

export const CardTitle = ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h3
    className={cn('text-balance text-2xl font-semibold tracking-[-0.02em]', className)}
    {...props}
  />
);

export const CardBody = ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('text-ink-muted text-pretty text-base leading-relaxed', className)} {...props} />
);

/** The three dots — lilac, stone, green — that punctuate the reference layouts. */
export const DotCluster = ({ className }: { className?: string }) => (
  <span className={cn('inline-flex items-center gap-1.5', className)} aria-hidden="true">
    <span className="rounded-pill bg-lilac-soft size-3.5" />
    <span className="rounded-pill bg-border-strong size-3.5" />
    <span className="rounded-pill bg-accent size-3.5" />
  </span>
);

export { cardVariants };
