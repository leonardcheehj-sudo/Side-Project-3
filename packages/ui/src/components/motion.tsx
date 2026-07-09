'use client';

import { motion, useReducedMotion, type Variants } from 'framer-motion';
import * as React from 'react';
import { cn } from '../lib/cn';

/**
 * Motion primitives.
 *
 * Every animation here is gated on `useReducedMotion()`. When a visitor has
 * "reduce motion" enabled the elements render at their final state immediately
 * — no fade, no travel — rather than animating faster. Vestibular disorders are
 * not a preference for "less bouncy".
 *
 * Props are deliberately narrow rather than `React.HTMLAttributes<…>`: Framer's
 * `onDrag` / `onAnimationStart` signatures conflict with the DOM ones, and the
 * honest fix is to not accept props we never forward.
 */

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
const DURATION = 0.64;

interface MotionBaseProps {
  className?: string;
  children?: React.ReactNode;
  id?: string;
}

export interface RevealProps extends MotionBaseProps {
  /** Seconds to wait before this element starts. */
  delay?: number;
  /** Pixels travelled on entry. */
  distance?: number;
}

/** Fade + rise, once, when the element first crosses into the viewport. */
export const Reveal = ({ delay = 0, distance = 24, className, children, id }: RevealProps) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      id={id}
      className={cn(className)}
      initial={prefersReducedMotion ? false : { opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: DURATION, delay, ease: EASE_OUT_EXPO }}
    >
      {children}
    </motion.div>
  );
};

/** Parent that staggers its `<StaggerItem>` children. */
export const Stagger = ({
  className,
  children,
  id,
  stagger = 0.08,
}: MotionBaseProps & { stagger?: number }) => {
  const prefersReducedMotion = useReducedMotion();

  const variants: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: prefersReducedMotion ? 0 : stagger } },
  };

  return (
    <motion.div
      id={id}
      className={cn(className)}
      variants={variants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
    >
      {children}
    </motion.div>
  );
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: DURATION, ease: EASE_OUT_EXPO } },
};

/** A child of `<Stagger>`. Inherits the parent's orchestration. */
export const StaggerItem = ({ className, children, id }: MotionBaseProps) => {
  const prefersReducedMotion = useReducedMotion();

  // Drop out of Framer entirely rather than passing `variants={undefined}`:
  // under `exactOptionalPropertyTypes` that is a type error, and it is also just
  // a motion component doing no motion.
  if (prefersReducedMotion) {
    return (
      <div id={id} className={cn(className)}>
        {children}
      </div>
    );
  }

  return (
    <motion.div id={id} className={cn(className)} variants={itemVariants}>
      {children}
    </motion.div>
  );
};

/**
 * Word-by-word entrance for hero headlines.
 *
 * Each word gets its own clipping mask so it rises out of the line above it.
 * The whole phrase is exposed once via `aria-label` and the animated spans are
 * hidden from the accessibility tree — otherwise a screen reader announces the
 * headline one word per node.
 */
export const AnimatedHeadline = ({
  text,
  className,
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <span className={className}>{text}</span>;
  }

  const words = text.split(' ');

  return (
    <span className={className} aria-label={text}>
      {words.map((word, index) => (
        // The separating space sits *outside* the clipping mask — inside an
        // inline-block, trailing whitespace collapses and the words run together.
        <React.Fragment key={`${word}-${index}`}>
          <span
            aria-hidden="true"
            className="inline-block overflow-hidden pb-[0.08em] align-bottom"
          >
            <motion.span
              className="inline-block"
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, delay: delay + index * 0.06, ease: EASE_OUT_EXPO }}
            >
              {word}
            </motion.span>
          </span>
          {index < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </span>
  );
};
