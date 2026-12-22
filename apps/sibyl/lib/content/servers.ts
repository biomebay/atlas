import { z } from 'zod';
import { cached } from '@/lib/cache/store';
import { CACHE_TAGS } from '@/lib/cache/tags';
import { DEFAULT_SERVER, type Server } from '@/lib/content/default-server';
import { getServerEnv } from '@/lib/env/server';
import { http } from '@/lib/utils/http';
import { buildVolumeUrl } from '@/lib/volume';

const payloadSchema = z.object({
  data: z.array(
    z.object({
      name: z.string(),
      value: z.string(),
      href: z.string().optional(),
      img: z.string().optional(),
    }),
  ),
});

const namesSchema = z.object({
  data: z.object({
    servers: z.record(
      z.string(),
      z.object({
        fullname: z.string().optional(),
        fullname_en: z.string().nullish(),
      }),
    ),
  }),
});

type ServerNames = Map<string, { ru: string; en: string | null }>;

const FALLBACK: Server[] = [
  { id: DEFAULT_SERVER, name: 'Бисквит', nameEn: 'Bisquite', mapUrl: null, image: null },
];

let inflight: Promise<Server[]> | null = null;

/**
 * Servers from `/servers-with-map`, with names from `/server/status`; cached for
 * five minutes, falling back to the default server when the api fails.
 */
async function loadServers(): Promise<Server[]> {
  // one in-flight call wins when several requests miss the cache
  if (inflight) return inflight;

  inflight = fetchServers();
  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

async function fetchMapPayload() {
  try {
    return await http
      .get(`${getServerEnv().apiUrl}/servers-with-map`, {
        timeout: 2000,
        cache: 'no-store',
      })
      .json()
      .then((value) => payloadSchema.parse(value));
  } catch (error) {
    console.warn(
      '[sibyl] server list request failed, falling back to the default server:',
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

async function fetchServerNames(): Promise<ServerNames> {
  const names: ServerNames = new Map();

  try {
    const payload = await http
      .get(`${getServerEnv().apiUrl}/server/status`, {
        searchParams: { type: 'servers' },
        timeout: 2000,
        cache: 'no-store',
      })
      .json()
      .then((value) => namesSchema.parse(value));

    for (const [id, item] of Object.entries(payload.data.servers)) {
      const ru = item.fullname?.trim() ?? '';
      const en = item.fullname_en?.trim() ?? '';
      if (ru || en) names.set(id, { ru, en: en || null });
    }
  } catch (error) {
    console.warn(
      '[sibyl] server names request failed, using the server list names:',
      error instanceof Error ? error.message : error,
    );
  }

  return names;
}

function withNames(server: Server, names: ServerNames): Server {
  const localized = names.get(server.id);
  return {
    ...server,
    name: localized?.ru || server.name,
    nameEn: localized?.en || server.nameEn || server.name,
  };
}

async function fetchServers(): Promise<Server[]> {
  let servers: Server[] = [];
  const [payload, names] = await Promise.all([fetchMapPayload(), fetchServerNames()]);

  if (payload) {
    const seen = new Set<string>();
    for (const item of payload.data) {
      if (!item.value || seen.has(item.value)) continue;
      seen.add(item.value);
      const fallback = item.name || item.value;
      servers.push(
        withNames(
          {
            id: item.value,
            name: fallback,
            nameEn: fallback,
            mapUrl: item.href || null,
            image: item.img ? buildVolumeUrl(item.img) : null,
          },
          names,
        ),
      );
    }
  }

  if (servers.length === 0) servers = FALLBACK.map((server) => withNames(server, names));
  if (!servers.some((server) => server.id === DEFAULT_SERVER)) {
    servers.unshift(withNames(FALLBACK[0], names));
  }

  // the default server owns the unprefixed URLs
  servers.sort((a, b) => Number(b.id === DEFAULT_SERVER) - Number(a.id === DEFAULT_SERVER));

  return servers;
}

const cachedServers = cached('sibyl:servers', [CACHE_TAGS.servers], 5 * 60_000, loadServers);

export const getServers = cachedServers;
