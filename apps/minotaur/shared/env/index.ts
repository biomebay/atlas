const browserOrigin = typeof window === "undefined" ? "" : window.location.origin;
const devProxy = import.meta.env.DEV && browserOrigin.length > 0;

/** Browser calls in dev go through the Vite proxy to avoid CORS; SSR stays direct. */
export const apiBaseUrl = devProxy
  ? `${browserOrigin}/api`
  : import.meta.env.VITE_API_URL;
export const panelApiBaseUrl = devProxy
  ? `${browserOrigin}/panel-api`
  : import.meta.env.VITE_PANEL_API_URL;

export const env = {
  VITE_APP_URL: import.meta.env.VITE_APP_URL,
  VITE_APP_PORT: import.meta.env.VITE_APP_PORT,
  VITE_API_URL: import.meta.env.VITE_API_URL,
  VITE_PANEL_API_URL: import.meta.env.VITE_PANEL_API_URL,
  VITE_LANDING_URL: import.meta.env.VITE_LANDING_URL,
  VITE_WIKI_URL: import.meta.env.VITE_WIKI_URL,
  VITE_STATUS_URL: import.meta.env.VITE_STATUS_URL,
  VITE_UMAMI_URL: import.meta.env.VITE_UMAMI_URL,
  VITE_PORTAINER_URL: import.meta.env.VITE_PORTAINER_URL,
  VITE_GOTIFY_URL: import.meta.env.VITE_GOTIFY_URL,
  VITE_MAIN_DOMAIN: import.meta.env.VITE_MAIN_DOMAIN,
  VITE_VOLUME_URL: import.meta.env.VITE_VOLUME_URL,
  VITE_CAP_URL: import.meta.env.VITE_CAP_URL,
  VITE_CAP_SITE_KEY: import.meta.env.VITE_CAP_SITE_KEY,
  VITE_SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN,
}
