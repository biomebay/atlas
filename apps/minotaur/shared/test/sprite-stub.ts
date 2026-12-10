export type SpritesMeta = Record<string, string[]>
export type SpritePrepareConfig = { baseUrl?: string }

const fallback = {
  symbol: { viewBox: "0 0 24 24", width: 24, height: 24 },
  href: "",
}

export const sprites = {
  experimental_get: () => fallback,
}
