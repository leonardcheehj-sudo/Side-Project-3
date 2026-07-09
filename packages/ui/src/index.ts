/**
 * @homeos/ui — the design system.
 *
 * Source-only: consumers add `@homeos/ui` to `transpilePackages` and pull
 * `@homeos/ui/tokens.css` into their global stylesheet. Shipping source rather
 * than a bundle keeps `'use client'` directives intact and lets Tailwind scan
 * the class names, which a pre-bundled package would have already inlined.
 */

export { cn } from './lib/cn';
export { Button, buttonVariants, type ButtonProps } from './components/button';
export {
  Card,
  CardBody,
  CardLabel,
  CardTitle,
  DotCluster,
  cardVariants,
  type CardProps,
} from './components/card';
export {
  Container,
  DisplayHeading,
  Eyebrow,
  Section,
  type SectionProps,
} from './components/layout';
export {
  AnimatedHeadline,
  Reveal,
  Stagger,
  StaggerItem,
  type RevealProps,
} from './components/motion';
