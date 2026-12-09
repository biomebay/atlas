'use client';

import { Menu } from '@ark-ui/react/menu';
import { Portal } from '@ark-ui/react/portal';
import { reatomComponent } from '@reatom/npm-react';
import { IconCheck } from '@tabler/icons-react';
import type { Locale } from '@/paraglide/runtime';
import { m } from '@/paraglide/messages';
import { $locale, setLocale, writeLocaleCookie } from '@/shared/models/locale.model';
import { Icon, type IconName } from '@/shared/ui/sprite-icon';

const FLAG_ICON: Record<Locale, IconName> = {
  ru: 'sprite:flag-ru',
  en: 'sprite:flag-en',
};

const LOCALES: { value: Locale; label: string }[] = [
  { value: 'ru', label: 'Русский' },
  { value: 'en', label: 'English' },
];

function Flag({ locale, className }: { locale: Locale; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-flex size-4 shrink-0 overflow-hidden rounded-full ring-1 ring-black/10 ${className ?? ''}`}
    >
      <Icon name={FLAG_ICON[locale]} className="size-full" />
    </span>
  );
}

export const LanguageMenu = reatomComponent<{ inline?: boolean }>(({ ctx, inline }) => {
  const locale = ctx.spy($locale);

  const choose = (value: Locale) => {
    if (value === locale) return;
    writeLocaleCookie(value);
    setLocale(ctx, value);
    window.location.reload();
  };

  const content = (
    <Menu.Positioner>
      <Menu.Content
        className="
          z-60 min-w-40 rounded-lg border border-fd-border bg-fd-popover p-1
          text-fd-popover-foreground shadow-lg outline-none
          data-[state=open]:animate-in data-[state=open]:fade-in
          data-[state=closed]:animate-out data-[state=closed]:fade-out
        "
      >
        {LOCALES.map((item) => {
          const selected = item.value === locale;

          return (
            <Menu.Item key={item.value} value={item.value} asChild>
              <button
                type="button"
                onClick={() => choose(item.value)}
                className="
                  flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none
                  transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground
                "
              >
                <Flag locale={item.value} />
                <span className="flex-1 text-start">{item.label}</span>
                <IconCheck
                  size={14}
                  stroke={2}
                  className={selected ? 'text-fd-primary opacity-100' : 'opacity-0'}
                  aria-hidden
                />
              </button>
            </Menu.Item>
          );
        })}
      </Menu.Content>
    </Menu.Positioner>
  );

  return (
    <Menu.Root>
      <Menu.Trigger
        data-testid="language-menu"
        aria-label={m['language.toggle']({}, { locale })}
        title={LOCALES.find((item) => item.value === locale)?.label}
        className="
          inline-flex size-8 items-center justify-center rounded-lg transition-colors
          hover:bg-fd-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring
        "
      >
        <Flag locale={locale} />
      </Menu.Trigger>
      {/* A portal would land outside the modal sheet, where the dialog inerts it. */}
      {inline ? content : <Portal>{content}</Portal>}
    </Menu.Root>
  );
}, 'LanguageMenu');
