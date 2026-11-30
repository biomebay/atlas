import { atom } from '@reatom/framework';
import type { Server } from '@/lib/content/default-server';

export const $servers = atom<Server[]>([], 'servers');
export const $serverSlugs = atom<Record<string, string[]>>({}, 'serverSlugs');
