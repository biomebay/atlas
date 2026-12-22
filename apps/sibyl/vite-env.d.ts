/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SITE_URL: string;
  readonly VITE_LANDING_URL: string;
  readonly VITE_APP_URL: string;
  readonly VITE_API_URL: string;
  readonly VITE_VOLUME_URL: string;
  readonly VITE_UMAMI_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
