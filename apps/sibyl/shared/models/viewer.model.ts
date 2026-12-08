import { action, atom, onConnect } from '@reatom/framework';

export type Viewer = { nickname: string; canEdit: boolean; avatar: string | null };

export const $viewer = atom<Viewer | null>(null, 'viewer');

export const setViewer = action((ctx, viewer: Viewer | null) => {
  $viewer(ctx, viewer);
}, 'viewer.set');

export const $userMenuOpen = atom(false, 'userMenu.open');

export const setUserMenuOpen = action((ctx, open: boolean) => {
  $userMenuOpen(ctx, open);
}, 'userMenu.set');

const MENU_SELECTOR = '[data-scope="menu"]';

onConnect($userMenuOpen, (ctx) => {
  if (!ctx.get($userMenuOpen)) return;

  const onPointerDown = (event: PointerEvent) => {
    if (event.target instanceof Element && event.target.closest(MENU_SELECTOR)) return;
    setUserMenuOpen(ctx, false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') setUserMenuOpen(ctx, false);
  };

  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown);

  return () => {
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('keydown', onKeyDown);
  };
});
