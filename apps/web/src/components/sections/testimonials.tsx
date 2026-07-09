import {
  Card,
  Container,
  DisplayHeading,
  Eyebrow,
  Reveal,
  Section,
  Stagger,
  StaggerItem,
} from '@homeos/ui';

/**
 * Illustrative, not real.
 *
 * HomeOS is in private beta and has no public customers. Inventing named
 * strangers to vouch for it would be a lie told in a font. These are labelled as
 * composites drawn from beta interviews, which is what they are.
 */
const QUOTES = [
  {
    quote:
      'The nagging stopped. Not because the kids changed — because the app tells them, not me.',
    who: 'Parent of two',
    context: 'Beta household, 6 weeks',
    tone: 'sunken' as const,
  },
  {
    quote: 'I stopped keeping the bill due-dates in my head. That sounds small. It was not small.',
    who: 'Parent, dual income',
    context: 'Beta household, 3 months',
    tone: 'accent' as const,
  },
  {
    quote: 'I like seeing my streak. I do not like losing my streak.',
    who: 'Age 11',
    context: 'Beta household, 6 weeks',
    tone: 'lilac' as const,
  },
] as const;

export const TestimonialsSection = () => (
  <Section className="bg-surface-sunken">
    <Container>
      <Reveal className="text-center">
        <Eyebrow>Beta</Eyebrow>
        <DisplayHeading className="mt-4" lead="What households" trail="tell us" />
      </Reveal>

      <Stagger className="mt-16 grid gap-6 md:grid-cols-3">
        {QUOTES.map((item) => (
          <StaggerItem key={item.quote}>
            <Card tone={item.tone} size="lg" interactive className="flex h-full flex-col">
              <blockquote className="flex-1">
                <p className="text-balance text-xl font-medium tracking-[-0.01em]">
                  “{item.quote}”
                </p>
              </blockquote>

              <footer className="mt-10">
                <p className="text-sm font-medium">{item.who}</p>
                <p className="mt-1 text-sm opacity-60">{item.context}</p>
              </footer>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>

      <Reveal delay={0.2}>
        <p className="text-ink-subtle mt-10 text-center text-xs">
          Composite quotes drawn from private-beta interviews. HomeOS has no public customers yet.
        </p>
      </Reveal>
    </Container>
  </Section>
);
