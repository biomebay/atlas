import type { ImgHTMLAttributes } from 'react';
import { cn } from './cn';

/** Local pixel-face fallback for a missing or broken player skin. */
const FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges">
<rect width="8" height="8" fill="#343b4a"/>
<rect x="1" y="1" width="6" height="6" fill="#bf8f6b"/>
<rect x="1" y="1" width="6" height="2" fill="#5b3d2e"/>
<rect x="2" y="4" width="1" height="1" fill="#f2f2f2"/>
<rect x="5" y="4" width="1" height="1" fill="#f2f2f2"/>
<rect x="2" y="5" width="1" height="1" fill="#1b1f27"/>
<rect x="5" y="5" width="1" height="1" fill="#1b1f27"/>
<rect x="3" y="6" width="2" height="1" fill="#6b3e36"/>
</svg>`;
export const AVATAR_FALLBACK = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(FALLBACK_SVG)}`;

type AvatarProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width' | 'height'> & {
  /** Head of the player skin, `null` or an empty string shows the fallback. */
  url?: string | null;
  nickname?: string;
  className?: string;
};

/**
 * Square player head for every app: the image is clipped by the container, a broken or
 * missing skin falls back to Steve, including images that failed before hydration.
 */
export function Avatar({ url, nickname, className, alt, ...props }: AvatarProps) {
  return (
    <span
      className={cn(
        'relative block aspect-square select-none overflow-hidden rounded-sm border bg-black/10',
        className,
      )}
    >
      <img
        ref={(image) => {
          if (image?.complete && image.naturalWidth === 0) image.src = AVATAR_FALLBACK;
        }}
        src={url || AVATAR_FALLBACK}
        onError={(event) => {
          event.currentTarget.onerror = null;
          event.currentTarget.src = AVATAR_FALLBACK;
        }}
        alt={alt ?? nickname ?? ''}
        loading="eager"
        className="absolute inset-0 size-full object-cover [image-rendering:pixelated]"
        {...props}
      />
    </span>
  );
}
