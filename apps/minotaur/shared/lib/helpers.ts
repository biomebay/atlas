import { env } from "../env";
import { translate } from "@/shared/locales/helpers"

export const getIsMobile = (ua: string) => /Mobile|Android|iPhone|iPad/i.test(ua);

export const wrapTitle = (i: string) => `Biomebay > ${i}`;

const softwareRenderers = [
  'swiftshader',
  'llvmpipe',
  'software rasterizer',
  'microsoft basic render driver',
  'vmware svga ii',
  'virtualbox graphics adapter'
];

export function detectHardwareAcceleration(): boolean {
  let gl: WebGLRenderingContext | null = null;
  const canvas = document.createElement('canvas');

  try {
    gl = (
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true }) ||
      canvas.getContext('experimental-webgl', { failIfMajorPerformanceCaveat: true })
    ) as WebGLRenderingContext | null;
  } catch (e) {
    return false;
  }
  if (!gl) {
    try {
      gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    } catch (e) {
      return false;
    }
    if (!gl) return false;
  }

  const debugInfo = gl.getExtension('RENDERER');
  let rendererName = '';

  if (debugInfo) {
    rendererName = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || gl.getParameter(gl.RENDERER);
  } else {
    rendererName = gl.getParameter(gl.RENDERER);
  }

  rendererName = rendererName.toLowerCase();

  for (const softwareKeyword of softwareRenderers) {
    if (rendererName.includes(softwareKeyword)) {
      if (import.meta.env.DEV) {
        console.warn(`Potential software WebGL renderer detected: ${rendererName}`);
      }
      return false;
    }
  }

  return true;
}

const BOT_UA_PATTERNS = [
  /bot/i,
  /crawler/i,
  /spider/i,
  /slurp/i,
  /curl/i,
  /wget/i,
  /python-requests/i,
  /axios/i,
] as const;

export function isBotRequest(headers: Record<string, string | undefined>, pathname?: string): boolean {
  const ua = headers['user-agent'] ?? '';
  const accept = headers['accept'] ?? '';
  const referer = headers['referer'] ?? '';

  const isBotUA = BOT_UA_PATTERNS.some((re) => re.test(ua));
  const missingCommonHeaders = !ua || !accept || (!referer && !accept.includes('text/html'));

  const result = isBotUA || missingCommonHeaders;

  if (result && import.meta.env.DEV) {
    if (pathname) {
      console.warn(`Prevented bot request at ${pathname}`);
    }
  }

  return result;
}

const NOT_EXIST_TYPES_ARR = ["player", "land", "store.item", "default"] as const;

const NOT_EXIST_TYPE_KEYS = {
  "player": "errors.player-not-found",
  "land": "errors.land-not-found",
  "store.item": "errors.item-not-found",
  "default": "errors.resource-not-found",
} as const satisfies Record<typeof NOT_EXIST_TYPES_ARR[number], string>;

export const NOT_EXIST_TYPES: Record<typeof NOT_EXIST_TYPES_ARR[number], string> = {
  "player": translate[NOT_EXIST_TYPE_KEYS.player](),
  "land": translate[NOT_EXIST_TYPE_KEYS.land](),
  "store.item": translate[NOT_EXIST_TYPE_KEYS["store.item"]](),
  "default": translate[NOT_EXIST_TYPE_KEYS.default](),
};

export const getNotExistUrlByEntity = (t?: keyof typeof NOT_EXIST_TYPES): `/not-exist?t=${NonNullable<typeof t>}` => {
  return `/not-exist?t=${t ?? "default"}`
}
export const getNotExistType = (search: Record<string, string>): typeof NOT_EXIST_TYPES_ARR[number] => {
  return NOT_EXIST_TYPES_ARR.find((t) => t === search.t) ?? "default"
}

export const getStaticImage = (target: string) => `${env.VITE_VOLUME_URL}/static/${target}`
