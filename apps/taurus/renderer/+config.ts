import type { Config } from "vike/types";
import vikeSolid from 'vike-solid/config'

// Vike evaluates this file in Node before Vite inlines import.meta.env.
// vite.config.ts copies VITE_* into process.env before the config is loaded.
const requiredEnv = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value.replace(/\/+$/, "");
};

const landingUrl = requiredEnv("VITE_LANDING_URL");
const appUrl = requiredEnv("VITE_APP_URL");
const apiUrl = requiredEnv("VITE_API_URL");
const wikiUrl = requiredEnv("VITE_WIKI_URL");

export default {
  title: "Biomebay",
  extends: [vikeSolid],
  passToClient: ['snapshot'],
  ssr: true,
  redirects: {
    "/wiki": `${wikiUrl}/`,
    "/wiki/*": `${wikiUrl}/*`,
    "/map": `${appUrl}/map`,
    "/map/*": `${appUrl}/map/*`,
    "/info/privacy": `${apiUrl}/misc/privacy`,
    "/info/terms": `${apiUrl}/misc/terms`,
    "/info/contacts": `${apiUrl}/misc/contacts`,
    "/info/credits": "/credits",
    "/discord": `${apiUrl}/misc/discord`,
    "/telegram": `${apiUrl}/misc/telegram`
  },
} satisfies Config;
