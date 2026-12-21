'use client';

import { Menu } from '@ark-ui/react/menu';
import { Portal } from '@ark-ui/react/portal';
import { reatomComponent } from '@reatom/npm-react';
import { Avatar, Chip } from '@repo/ui';
import { m } from '@/paraglide/messages';
import { $locale } from '@/shared/models/locale.model';
import { $viewer } from '@/shared/models/viewer.model';
import { Icon } from '@/shared/ui/sprite-icon';

/** Player head: nickname, role and a link to the main web app. */
export const UserMenu = reatomComponent<{ inline?: boolean }>(({ ctx, inline }) => {
  const viewer = ctx.spy($viewer);
  const locale = ctx.spy($locale);
  if (!viewer) return null;

  const appLabel = m['user.open-app']({}, { locale });

  const panel = (
    <div className="flex items-center gap-2.5">
      <Avatar
        url={viewer.avatar}
        nickname={viewer.nickname}
        className="size-10 shrink-0 border-fd-border bg-fd-muted"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-sm font-semibold leading-4">{viewer.nickname}</span>
        {viewer.canEdit ? (
          <Chip
            data-testid="editor-chip"
            size="sm"
            className="h-5 w-fit border-fd-primary/30 bg-fd-primary/10 py-0 text-fd-primary"
          >
            <Icon name="sprite:pencil" className="size-3" />
            {m['layout.editor-badge']({}, { locale })}
          </Chip>
        ) : (
          <Chip
            size="sm"
            className="h-5 w-fit border-fd-border bg-fd-muted py-0 text-fd-muted-foreground"
          >
            {m['user.role-player']({}, { locale })}
          </Chip>
        )}
      </div>
      <Menu.Item asChild value="web-app">
        <a
          href={process.env.NEXT_PUBLIC_APP_URL}
          target="_blank"
          rel="noreferrer"
          aria-label={appLabel}
          title={appLabel}
          className="
            inline-flex size-8 shrink-0 self-center items-center justify-center rounded-md
            text-fd-muted-foreground transition-colors
            hover:bg-fd-accent hover:text-fd-accent-foreground
            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring
          "
        >
          <Icon name="sprite:external-link" className="size-4" />
        </a>
      </Menu.Item>
    </div>
  );

  const content = (
    <Menu.Positioner>
      <Menu.Content
        className="
          z-50 min-w-64 rounded-lg border border-fd-border bg-fd-popover p-2
          text-fd-popover-foreground shadow-lg outline-none
          data-[state=open]:animate-in data-[state=open]:fade-in
          data-[state=closed]:animate-out data-[state=closed]:fade-out
        "
      >
        {panel}
      </Menu.Content>
    </Menu.Positioner>
  );

  return (
    <Menu.Root>
      <Menu.Trigger
        data-testid="user-menu"
        aria-label={m['user.menu']({}, { locale })}
        className="
          relative block size-8 rounded-md transition hover:opacity-90
          focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring
        "
      >
        <Avatar
          url={viewer.avatar}
          nickname={viewer.nickname}
          className="size-8 border-fd-border bg-fd-muted"
        />
      </Menu.Trigger>
      {/* A portal would land outside the modal sheet, where the dialog inerts it. */}
      {inline ? content : <Portal>{content}</Portal>}
    </Menu.Root>
  );
}, 'UserMenu');
