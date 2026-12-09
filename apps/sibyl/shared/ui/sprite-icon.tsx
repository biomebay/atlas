import type { ComponentProps } from 'react';
import { sprites, type SpritesMeta } from '@/shared/types/gen/icon/sprite.gen';

export type IconName = {
  [Key in keyof SpritesMeta]: `${Key}:${SpritesMeta[Key]}`;
}[keyof SpritesMeta];

export type IconProps = ComponentProps<'svg'> & {
  name: IconName;
};

/** Renders a symbol from the shared sprite generated from pkgs/assets/svg. */
export function Icon({ name, className, ...props }: IconProps) {
  const [spriteName, symbolName] = name.split(':');

  if (!spriteName || !symbolName) return null;

  const item = sprites.experimental_get(spriteName, symbolName, {
    baseUrl: '/sprites/',
  });

  if (!item) return null;

  return (
    <svg
      viewBox={item.symbol.viewBox}
      focusable="false"
      aria-hidden
      className={className}
      {...props}
    >
      <use href={item.href} />
    </svg>
  );
}
