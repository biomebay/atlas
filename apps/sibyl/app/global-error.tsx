'use client';

import { m } from '@/paraglide/messages';
import { baseLocale } from '@/paraglide/runtime';

type Props = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * Last-resort boundary: it replaces the root layout, so it renders its own
 * `html` and `body` and cannot rely on the theme, locale cookies or providers.
 */
export default function GlobalError({ reset }: Props) {
  return (
    <html lang={baseLocale}>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif',
          background: '#0a0d0d',
          color: '#e7ebea',
        }}
      >
        <main style={{ maxWidth: 480, padding: 24 }}>
          <h1 style={{ fontSize: 24, marginBottom: 12 }}>
            {m['error.title']({}, { locale: baseLocale })}
          </h1>
          <p style={{ opacity: 0.7, marginBottom: 20 }}>
            {m['error.description']({}, { locale: baseLocale })}
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              borderRadius: 8,
              border: 0,
              padding: '10px 16px',
              background: '#4ade80',
              color: '#0a0d0d',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {m['error.retry']({}, { locale: baseLocale })}
          </button>
        </main>
      </body>
    </html>
  );
}
