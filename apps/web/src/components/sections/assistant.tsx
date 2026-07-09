'use client';

import { Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn, Container, DisplayHeading, Eyebrow, Reveal, Section } from '@homeos/ui';

/**
 * A canned transcript, not a live model call.
 *
 * Wiring the real assistant into an unauthenticated marketing page would mean
 * shipping an API key to the browser or standing up a rate-limited public proxy.
 * The answers below are the exact strings `LocalAiProvider` produces for this
 * household, so what a visitor reads here is what the product actually says.
 */
const EXCHANGES = [
  {
    question: 'What needs to be done today?',
    answer:
      "Three things are outstanding: Ava still needs to water the plants, dinner isn't started, and Johnny's dishes are due at 6pm.",
  },
  {
    question: 'When is the bin collection?',
    answer:
      'Tuesday. I noticed the household has no recurring bins chore, so I have drafted one for Monday evening — a parent needs to approve it.',
  },
  {
    question: 'What bills are coming up?',
    answer:
      'Electricity in 6 days ($142.50), Water in 9 days ($38.20), Internet in 12 days ($49.90).',
  },
] as const;

const TYPE_INTERVAL_MS = 14;

export const AssistantSection = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const exchange = EXCHANGES[activeIndex] ?? EXCHANGES[0];
  const answer = exchange.answer;

  const [charCount, setCharCount] = useState(0);

  // Restart the typewriter whenever the visitor picks a different question.
  useEffect(() => {
    if (prefersReducedMotion) {
      setCharCount(answer.length);
      return;
    }

    setCharCount(0);
    const timer = setInterval(() => {
      setCharCount((count) => {
        if (count >= answer.length) {
          clearInterval(timer);
          return count;
        }
        return count + 1;
      });
    }, TYPE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [answer, prefersReducedMotion]);

  const typed = useMemo(() => answer.slice(0, charCount), [answer, charCount]);
  const isTyping = charCount < answer.length;

  return (
    <Section id="assistant" className="bg-surface">
      <Container>
        <Reveal className="text-center">
          <Eyebrow>Assistant</Eyebrow>
          <DisplayHeading className="mt-4" lead="Just ask." trail="HomeOS already knows." />
        </Reveal>

        <Reveal delay={0.1} className="mx-auto mt-16 max-w-2xl">
          <div className="rounded-card-lg border-border bg-surface-raised shadow-card border p-6 sm:p-8">
            {/* Question chips */}
            <div
              role="tablist"
              aria-label="Example questions"
              className="flex flex-wrap justify-center gap-2"
            >
              {EXCHANGES.map((item, index) => (
                <button
                  key={item.question}
                  type="button"
                  role="tab"
                  aria-selected={index === activeIndex}
                  onClick={() => setActiveIndex(index)}
                  className={cn(
                    'rounded-pill duration-(--duration-fast) px-4 py-2 text-sm transition-colors',
                    'focus-visible:ring-focus focus-visible:outline-none focus-visible:ring-2',
                    index === activeIndex
                      ? 'bg-ink text-ink-inverse'
                      : 'bg-surface-sunken text-ink-muted hover:text-ink',
                  )}
                >
                  {item.question}
                </button>
              ))}
            </div>

            {/* Answer. aria-live so a screen reader announces the new answer once
                it settles, rather than reading every intermediate character. */}
            <div className="rounded-card bg-surface-sunken mt-8 flex gap-4 p-6">
              <span
                className="rounded-pill bg-accent text-accent-foreground flex size-9 shrink-0 items-center justify-center"
                aria-hidden="true"
              >
                <Sparkles className="size-4" />
              </span>

              <p
                aria-live="polite"
                aria-atomic="true"
                className="text-ink min-h-20 text-pretty text-base leading-relaxed"
              >
                {prefersReducedMotion ? answer : typed}
                {isTyping ? (
                  <span
                    aria-hidden="true"
                    className="bg-ink ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.15em] animate-pulse"
                  />
                ) : null}
              </p>
            </div>

            <p className="text-ink-subtle mt-6 text-center text-xs">
              The assistant proposes. A parent approves. It never changes your household on its own.
            </p>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
};
