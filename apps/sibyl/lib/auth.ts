import { getRequestHeaders } from '@tanstack/react-start/server';
import { cached } from '@/lib/cache/store';
import { getServerEnv } from '@/lib/env/server';
import { http } from '@/lib/utils/http';
import { buildVolumeUrl } from '@/lib/volume';

/** Fallback head built against the configured volume host. */
const FALLBACK_AVATAR = (() => {
  const url = buildVolumeUrl('static/fallback/steve_head.png');
  if (!url) throw new Error('VITE_VOLUME_URL must point to the public volume');
  return url;
})();

export type Viewer = {
  nickname: string;
  canEdit: boolean;
  avatar: string | null;
  avatarFallback: string;
};

type AccessPayload = {
  id?: string | number | null;
  name?: string | null;
  username?: string | null;
  nickname?: string | null;
  canEdit?: boolean;
  data?: AccessPayload;
  user?: AccessPayload;
};

type Access = { nickname: string; canEdit: boolean };

/** Forward the incoming cookie to `WIKI_AUTH_CHECK_URL`; one call per request. */
export async function getAccess(): Promise<Access | null> {
  const env = getServerEnv();

  if (env.editorOpen) return { nickname: 'local', canEdit: true };

  const checkUrl = env.authCheckUrl;
  if (!checkUrl) return null;

  const cookie = getRequestHeaders().get('cookie');
  if (!cookie) return null;

  try {
    const payload = await http
      .get(checkUrl, { headers: { cookie }, cache: 'no-store' })
      .json<AccessPayload>()
      .catch(() => null);

    const user = payload?.data ?? payload?.user ?? payload;
    const nickname = user?.nickname ?? user?.name ?? user?.username;
    if (!nickname || typeof nickname !== 'string') return null;

    const canEdit = payload?.data?.canEdit ?? payload?.canEdit ?? false;

    return { nickname, canEdit };
  } catch (error) {
    console.warn(
      '[sibyl] access check failed, treating the request as anonymous:',
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

/** Player skin from the public volume, or `null`. */
async function getAvatar(nickname: string): Promise<string | null> {
  const checkUrl = getServerEnv().authCheckUrl;
  if (!checkUrl) return null;

  try {
    const base = new URL(checkUrl).origin;
    const payload = await http
      .get(`${base}/server/player/${encodeURIComponent(nickname)}`, { cache: 'no-store' })
      .json<{ data?: { avatar?: string | null } }>();

    return payload?.data?.avatar ?? null;
  } catch {
    return null;
  }
}

/** Skins change rarely: cache per nickname for 15 minutes. */
const getCachedAvatar = cached('sibyl:avatar', [], 15 * 60_000, getAvatar);

/** Signed-in user data for the header badge. */
export async function getViewer(): Promise<Viewer | null> {
  const access = await getAccess();
  if (!access) return null;

  return {
    ...access,
    avatar: (await getCachedAvatar(access.nickname)) ?? FALLBACK_AVATAR,
    avatarFallback: FALLBACK_AVATAR,
  };
}
