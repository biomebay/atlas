import { z } from 'zod';

/**
 * Variables that reach the browser. `process.env.NEXT_PUBLIC_*` has to be read
 * literally, otherwise Next.js cannot inline it at build time.
 */
export const publicEnv = {
  siteUrl: z.url().parse(process.env.NEXT_PUBLIC_SITE_URL),
  landingUrl: z.url().parse(process.env.NEXT_PUBLIC_LANDING_URL),
  appUrl: z.url().parse(process.env.NEXT_PUBLIC_APP_URL),
  apiUrl: z.url().parse(process.env.NEXT_PUBLIC_API_URL),
  volumeUrl: z.url().parse(process.env.NEXT_PUBLIC_VOLUME_URL),
  umamiUrl: z.url().parse(process.env.NEXT_PUBLIC_UMAMI_URL),
} as const;
