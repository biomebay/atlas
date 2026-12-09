'use client';

import { SidebarTrigger } from 'fumadocs-ui/layouts/notebook/slots/sidebar';
import type { ComponentProps } from 'react';
import { Icon } from '@/shared/ui/sprite-icon';

type Props = ComponentProps<typeof SidebarTrigger>;

/** Mobile nav trigger: the shared three-bar sprite instead of the panel icon. */
export function WikiSidebarTrigger({ children: _children, ...props }: Props) {
  return (
    <SidebarTrigger {...props}>
      <Icon name="sprite:menu-2" className="size-5" />
    </SidebarTrigger>
  );
}
