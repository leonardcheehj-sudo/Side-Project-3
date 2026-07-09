import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Button, Container, Reveal, Section } from '@homeos/ui';

export const CtaSection = () => (
  <Section className="bg-surface-sunken">
    <Container className="text-center">
      <Reveal>
        <h2 className="text-display-sm text-ink sm:text-display-lg text-balance">
          Thank you
          <br />
          <span className="text-ink-subtle">for your attention</span>
        </h2>
      </Reveal>

      <Reveal delay={0.15}>
        <p className="text-ink-muted mx-auto mt-8 max-w-lg text-pretty text-lg">
          HomeOS is in private beta. Join the list and we will hand you a family the week we open
          up.
        </p>
      </Reveal>

      <Reveal delay={0.25}>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="group">
            <Link href="/sign-up">
              Request access
              <ArrowRight
                className="duration-(--duration-fast) size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Button>

          {/* The contact pills from the reference deck's closing slide. */}
          {[
            { label: '@homeos', href: 'https://github.com' },
            { label: 'hello@homeos.dev', href: 'mailto:hello@homeos.dev' },
          ].map((pill) => (
            <a
              key={pill.label}
              href={pill.href}
              className="rounded-pill border-border bg-surface text-ink-muted hover:text-ink focus-visible:ring-focus border px-6 py-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2"
            >
              {pill.label}
            </a>
          ))}
        </div>
      </Reveal>
    </Container>
  </Section>
);
