import type { ComponentProps } from 'react';
import { sprites, type SpritesMeta } from '@/shared/types/gen/icon/sprite.gen';

export type IconName = {
  [Key in keyof SpritesMeta]: `${Key}:${SpritesMeta[Key]}`;
}[keyof SpritesMeta];

export type IconProps = ComponentProps<'svg'> & {
  name: IconName;
  invert?: boolean;
};

const SPRITES_CONFIG = { baseUrl: '/sprites/' };

const getIconMeta = (name: IconName) => {
  const [spriteName, symbolName] = name.split(':');
  if (!spriteName || !symbolName) return null;

  return sprites.experimental_get(spriteName, symbolName, SPRITES_CONFIG);
};

export function Icon({ name, className, invert, ...props }: IconProps) {
  const item = getIconMeta(name);
  if (!item) return null;

  const { symbol } = item;
  const scaleX = symbol.width > symbol.height;
  const scaleY = symbol.width < symbol.height;
  const classes = [
    invert ? (scaleY ? 'icon-y' : scaleX ? 'icon-x' : 'icon') : scaleX ? 'icon-x' : scaleY ? 'icon-y' : 'icon',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <svg
      viewBox={symbol.viewBox}
      focusable="false"
      aria-hidden
      className={classes}
      {...props}
    >
      <use href={item.href} />
    </svg>
  );
}
