'use client';

import { Menu, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, cn, Container } from '@homeos/ui';
import { ThemeToggle } from '@/components/theme-toggle';

const LINKS = [
  { href: '#features', label: 'features' },
  { href: '#assistant', label: 'assistant' },
  { href: '#pricing', label: 'pricing' },
] as const;

/**
 * The pill navigation from the reference deck: wordmark left, a segmented pill
 * of primary destinations, secondary links centre, actions right.
 *
 * Goes translucent-with-blur once the page scrolls, so the hero's imagery
 * passes behind it rather than colliding with a solid bar.
 */
export const SiteNav = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // A trapped-open menu behind a resized viewport is a classic mobile-nav bug.
  useEffect(() => {
    if (!menuOpen) return;
    const onResize = () => setMenuOpen(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [menuOpen]);

  return (
    <header
      className={cn(
        'duration-(--duration-base) sticky top-0 z-40 transition-colors',
        scrolled && 'border-border bg-surface/80 border-b backdrop-blur-xl',
      )}
    >
      <Container className="h-18 flex items-center justify-between gap-4 py-4">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="text-ink focus-visible:ring-focus text-xl font-bold tracking-[-0.04em] focus-visible:outline-none focus-visible:ring-2"
          >
            homeos<span className="text-accent">.</span>
          </Link>

          {/* The segmented pill. Purely decorative on the marketing site — the
              real app swaps these for workspace switchers. */}
          <div className="rounded-pill bg-surface-sunken hidden items-center p-1 sm:flex">
            <span className="rounded-pill bg-surface text-ink shadow-xs px-4 py-1.5 text-sm">
              home
            </span>
            <Link
              href="#features"
              className="rounded-pill text-ink-muted hover:text-ink px-4 py-1.5 text-sm transition-colors"
            >
              product
            </Link>
          </div>
        </div>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-ink-muted hover:text-ink focus-visible:ring-focus text-sm transition-colors focus-visible:outline-none focus-visible:ring-2"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Search"
            className="rounded-pill bg-ink text-ink-inverse focus-visible:ring-focus hidden size-9 items-center justify-center transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 sm:inline-flex"
          >
            <Search className="size-4" aria-hidden="true" />
          </button>

          <ThemeToggle />

          <Button asChild size="sm" variant="outline" className="hidden sm:inline-flex">
            <Link href="/sign-in">Sign in</Link>
          </Button>

          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/sign-up">Get started</Link>
          </Button>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="rounded-pill border-border text-ink inline-flex size-9 items-center justify-center border md:hidden"
          >
            {menuOpen ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Menu className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </Container>

      {menuOpen ? (
        <div id="mobile-menu" className="border-border bg-surface border-t md:hidden">
          <Container className="flex flex-col gap-1 py-4">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-card text-ink hover:bg-surface-sunken px-4 py-3 text-base"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 px-1">
              <Button asChild variant="outline" className="flex-1">
                <Link href="/sign-in">Sign in</Link>
              </Button>
              <Button asChild className="flex-1">
                <Link href="/sign-up">Get started</Link>
              </Button>
            </div>
          </Container>
        </div>
      ) : null}
    </header>
  );
};
