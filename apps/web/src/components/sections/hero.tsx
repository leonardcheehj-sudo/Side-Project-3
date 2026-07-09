'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { AnimatedHeadline, Button, Container, Reveal } from '@homeos/ui';
import { ProductMockup } from '@/components/product-mockup';

export const Hero = () => (
  <section className="relative overflow-hidden pb-20 pt-16 sm:pb-32 sm:pt-24">
    {/* A single soft wash behind the headline. Pointer-events off so it never
        swallows a click on the CTA sitting above it. */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[36rem] bg-[radial-gradient(60%_60%_at_50%_0%,var(--color-surface-sunken)_0%,transparent_100%)]"
    />

    <Container className="text-center">
      <Reveal>
        <p className="rounded-pill border-border bg-surface-raised text-ink-muted mb-8 inline-flex items-center gap-2 border px-4 py-1.5 text-xs">
          <span className="rounded-pill bg-accent size-1.5" aria-hidden="true" />
          Now in private beta
        </p>
      </Reveal>

      <h1 className="text-display-md text-ink sm:text-display-lg text-balance">
        <AnimatedHeadline text="HomeOS" />
        <br />
        <span className="text-ink-subtle">
          <AnimatedHeadline text="Your family’s operating system." delay={0.12} />
        </span>
      </h1>

      <Reveal delay={0.35}>
        <p className="text-ink-muted mx-auto mt-8 max-w-xl text-pretty text-lg">
          One place for chores, bills, schedules and everything your home needs. Assign, complete,
          and stay on the same page — without another group chat.
        </p>
      </Reveal>

      <Reveal delay={0.45}>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="group w-full sm:w-auto">
            <Link href="/sign-up">
              Get started
              <ArrowRight
                className="duration-(--duration-fast) size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
            <Link href="#features">See how it works</Link>
          </Button>
        </div>
      </Reveal>

      <Reveal delay={0.55}>
        <p className="text-ink-subtle mt-6 text-xs">
          Free for up to four people. No card required.
        </p>
      </Reveal>
    </Container>

    <Container className="mt-16 sm:mt-24">
      <Reveal delay={0.2} distance={40}>
        <ProductMockup />
      </Reveal>
    </Container>
  </section>
);
