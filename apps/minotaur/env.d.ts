declare global {
  interface ViteTypeOptions {
    strictImportMetaEnv: unknown
  }

  interface ImportMetaEnv {
    readonly VITE_APP_URL: string;
    readonly VITE_APP_PORT: string;
    readonly VITE_API_URL: string;
    readonly VITE_PANEL_API_URL: string;
    readonly VITE_LANDING_URL: string;
    readonly VITE_WIKI_URL: string;
    readonly VITE_STATUS_URL: string;
    readonly VITE_UMAMI_URL: string;
    readonly VITE_PORTAINER_URL: string;
    readonly VITE_GOTIFY_URL: string;
    readonly VITE_MAIN_DOMAIN: string;
    readonly VITE_VOLUME_URL: string;
    readonly VITE_CAP_URL: string;
    readonly VITE_CAP_SITE_KEY: string;
    readonly VITE_SENTRY_DSN: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv
  }
}

export { }
