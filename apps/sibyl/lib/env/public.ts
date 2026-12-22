import { z } from 'zod';

/** Public URLs: `import.meta.env.VITE_*` at build time, overridable via runtime env. */
function read(name: string, built: string | undefined): string | undefined {
  if (typeof process !== 'undefined') {
    const value = process.env[name];
    if (value) return value;
  }
  return built;
}

export const publicEnv = {
  siteUrl: z.url().parse(read('VITE_SITE_URL', import.meta.env.VITE_SITE_URL)),
  landingUrl: z.url().parse(read('VITE_LANDING_URL', import.meta.env.VITE_LANDING_URL)),
  appUrl: z.url().parse(read('VITE_APP_URL', import.meta.env.VITE_APP_URL)),
  apiUrl: z.url().parse(read('VITE_API_URL', import.meta.env.VITE_API_URL)),
  volumeUrl: z.url().parse(read('VITE_VOLUME_URL', import.meta.env.VITE_VOLUME_URL)),
  umamiUrl: z.url().parse(read('VITE_UMAMI_URL', import.meta.env.VITE_UMAMI_URL)),
} as const;
