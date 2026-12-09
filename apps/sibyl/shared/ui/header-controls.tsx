'use client';

import { ThemeToggle } from '@/shared/components/theme/theme-toggle';
import { UserMenu } from '@/shared/components/app/user-menu';
import { LanguageMenu } from '@/shared/ui/language-menu';

function Controls({ inline = false }: { inline?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <LanguageMenu inline={inline} />
      <ThemeToggle />
      <UserMenu inline={inline} />
    </div>
  );
}

/** Header controls; popovers are portalled so they clear the sticky header. */
export function HeaderControls() {
  return <Controls />;
}

/** Same controls inside the mobile sheet: no portals, the modal would inert them. */
export function InlineHeaderControls() {
  return <Controls inline />;
}
