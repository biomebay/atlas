// Vike evaluates renderer/+config.ts in Node before Vite inlines import.meta.env.
// vite.config.ts copies VITE_* into process.env before the config is loaded.
const apiUrl = (process.env.VITE_API_URL ?? "").replace(/\/+$/, "")
const landingUrl = (process.env.VITE_LANDING_URL ?? "").replace(/\/+$/, "")

export const aliases = {
  "/join": "/",
  "/privacy": `${apiUrl}/misc/privacy`,
  "/contacts": `${apiUrl}/misc/contacts`,
  "/terms": `${apiUrl}/misc/terms`,
  "/rules": `${landingUrl}/rules`
}
