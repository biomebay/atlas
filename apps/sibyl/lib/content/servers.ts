import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { z } from 'zod';
import { CACHE_TAGS } from '@/lib/cache/tags';
import { DEFAULT_SERVER, type Server } from '@/lib/content/default-server';
import { getServerEnv } from '@/lib/env/server';
import { http } from '@/lib/utils/http';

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

const FALLBACK: Server[] = [{ id: DEFAULT_SERVER, name: 'Bisquite', mapUrl: null, image: null }];

let inflight: Promise<Server[]> | null = null;

/**
 * Servers the wiki can show, from the public `/servers-with-map` endpoint. The api
 * is the source of truth; the list is cached for five minutes and a failed call
 * falls back to the default server so the wiki never goes down with the api.
 */
async function loadServers(): Promise<Server[]> {
  // several requests may miss the cache at the same time: one api call wins
  if (inflight) return inflight;

  inflight = fetchServers();
  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

async function fetchServers(): Promise<Server[]> {
  let servers: Server[] = [];

  try {
    const payload = await http
      .get(`${getServerEnv().apiUrl}/servers-with-map`, {
        timeout: 2000,
        cache: 'no-store',
      })
      .json()
      .then((value) => payloadSchema.parse(value));

    const seen = new Set<string>();
    for (const item of payload.data) {
      if (!item.value || seen.has(item.value)) continue;
      seen.add(item.value);
      servers.push({
        id: item.value,
        name: item.name || item.value,
        mapUrl: item.href || null,
        image: item.img || null,
      });
    }
  } catch (error) {
    console.warn(
      '[sibyl] server list request failed, falling back to the default server:',
      error instanceof Error ? error.message : error,
    );
    servers = [];
  }

  if (servers.length === 0) servers = FALLBACK;
  if (!servers.some((server) => server.id === DEFAULT_SERVER)) {
    servers.unshift(FALLBACK[0]);
  }

  // the default server comes first: it owns the unprefixed URLs
  servers.sort((a, b) => Number(b.id === DEFAULT_SERVER) - Number(a.id === DEFAULT_SERVER));

  return servers;
}

const cachedServers = unstable_cache(loadServers, ['sibyl:servers'], {
  tags: [CACHE_TAGS.servers],
  revalidate: 5 * 60,
});

/** Request-scoped wrapper: the layout, the page and its metadata share one list. */
export const getServers = cache(cachedServers);
