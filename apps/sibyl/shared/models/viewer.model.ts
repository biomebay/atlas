import { action, atom } from '@reatom/framework';

export type Viewer = {
  nickname: string;
  canEdit: boolean;
  avatar: string | null;
  avatarFallback: string;
};

export const $viewer = atom<Viewer | null>(null, 'viewer');

export const setViewer = action((ctx, viewer: Viewer | null) => {
  $viewer(ctx, viewer);
}, 'viewer.set');
