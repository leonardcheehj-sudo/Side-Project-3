import Link from 'next/link';
import { Container } from '@homeos/ui';

const COLUMNS = [
  {
    heading: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'Assistant', href: '#assistant' },
      { label: 'Pricing', href: '#pricing' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Changelog', href: '/changelog' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
  },
] as const;

export const SiteFooter = () => (
  <footer className="border-border bg-surface border-t">
    <Container className="py-16">
      <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-ink text-xl font-bold tracking-[-0.04em]">
            homeos<span className="text-accent">.</span>
          </p>
          <p className="text-ink-muted mt-4 max-w-xs text-pretty text-sm">
            The operating system for your household.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.heading} aria-label={column.heading}>
            <p className="text-ink text-sm font-medium">{column.heading}</p>
            <ul className="mt-4 space-y-3">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-ink-muted hover:text-ink focus-visible:ring-focus text-sm transition-colors focus-visible:outline-none focus-visible:ring-2"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-border mt-16 flex flex-col gap-2 border-t pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-ink-subtle text-xs">
          © {new Date().getFullYear()} HomeOS. A portfolio project, built as if it were shipping.
        </p>
        <p className="text-ink-subtle text-xs">Made with Next.js, NestJS and Prisma.</p>
      </div>
    </Container>
  </footer>
);
