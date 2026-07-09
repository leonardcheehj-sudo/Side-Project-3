import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { themeInitScript } from '@/lib/theme-script';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const SITE_URL = process.env['NEXT_PUBLIC_APP_URL'] ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'HomeOS — your family’s operating system',
    template: '%s · HomeOS',
  },
  description:
    'One place for chores, bills, schedules and everything your home needs. HomeOS keeps every member of the household on the same page.',
  keywords: ['family organiser', 'chore tracker', 'household management', 'shared calendar'],
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'HomeOS',
    title: 'HomeOS — your family’s operating system',
    description: 'One place for chores, bills, schedules and everything your home needs.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HomeOS — your family’s operating system',
    description: 'One place for chores, bills, schedules and everything your home needs.',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0b0c' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Runs before first paint — see lib/theme-script.ts for why. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="focus:rounded-pill focus:bg-ink focus:text-ink-inverse sr-only focus:not-sr-only focus:fixed focus:left-6 focus:top-6 focus:z-50 focus:px-5 focus:py-3 focus:text-sm"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
