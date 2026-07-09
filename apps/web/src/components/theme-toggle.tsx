'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@homeos/ui';
import { THEME_STORAGE_KEY } from '@/lib/theme-script';

type Theme = 'light' | 'dark';

/**
 * The toggle renders a stable placeholder until mounted.
 *
 * The server cannot know the visitor's theme — it lives in localStorage — so
 * rendering the "real" icon during SSR guarantees a hydration mismatch. The
 * placeholder keeps layout identical and swaps in the icon on the client.
 */
export const ThemeToggle = () => {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  }, []);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private browsing. The choice simply will not persist.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'rounded-pill inline-flex size-9 items-center justify-center',
        'border-border text-ink-muted border',
        'duration-(--duration-fast) hover:bg-surface-sunken hover:text-ink transition-colors',
        'focus-visible:ring-focus focus-visible:outline-none focus-visible:ring-2',
      )}
    >
      {theme === null ? (
        <span className="size-4" aria-hidden="true" />
      ) : theme === 'dark' ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </button>
  );
};
