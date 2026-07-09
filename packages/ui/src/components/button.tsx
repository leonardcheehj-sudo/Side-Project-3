import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../lib/cn';

const buttonVariants = cva(
  cn(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium',
    'transition-[background-color,color,transform,opacity] duration-(--duration-fast)',
    'ease-(--ease-out-expo) active:scale-[0.98]',
    // A visible focus ring for keyboard users, suppressed for pointer users.
    'outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2',
    'focus-visible:ring-offset-surface',
    'disabled:pointer-events-none disabled:opacity-50',
  ),
  {
    variants: {
      variant: {
        primary: 'bg-ink text-ink-inverse hover:bg-ink/90',
        accent: 'bg-accent text-accent-foreground hover:bg-accent-hover',
        secondary: 'bg-surface-sunken text-ink hover:bg-border',
        outline: 'border border-border-strong bg-transparent text-ink hover:bg-surface-sunken',
        ghost: 'bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink',
      },
      size: {
        sm: 'h-9 rounded-pill px-4 text-sm',
        md: 'h-11 rounded-pill px-6 text-sm',
        lg: 'h-14 rounded-pill px-8 text-base',
        icon: 'size-11 rounded-pill',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /**
   * Render the child element instead of a `<button>`, forwarding all classes.
   * Lets a Next `<Link>` look and behave like a button without nesting an
   * interactive element inside another — which fails WCAG and breaks keyboard nav.
   */
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    const merged = cn(buttonVariants({ variant, size }), className);

    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<{ className?: string }>;
      return React.cloneElement(child, {
        className: cn(merged, child.props.className),
      });
    }

    return (
      <button ref={ref} className={merged} {...props}>
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';

export { buttonVariants };
