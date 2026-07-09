import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge class names, letting later Tailwind utilities beat earlier ones.
 *
 * `clsx` resolves conditionals; `twMerge` resolves conflicts — without it,
 * `cn('px-4', 'px-8')` would emit both and the winner would depend on the order
 * Tailwind happened to write them into the stylesheet.
 */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
