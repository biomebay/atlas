import type { ImgHTMLAttributes } from 'react';
import { cn } from './cn';

type AvatarProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width' | 'height'> & {
  url?: string | null;
  /** Absolute fallback URL resolved by the app. */
  fallback: string;
  nickname?: string;
  className?: string;
};

export function Avatar({ url, fallback, nickname, className, alt, ...props }: AvatarProps) {
  return (
    <span
      className={cn(
        'relative block aspect-square select-none overflow-hidden rounded-sm border bg-black/10',
        className,
      )}
    >
      <img
        ref={(image) => {
          if (!image || image.getAttribute('src') === fallback) return;
          if (image.complete && image.naturalWidth === 0) image.src = fallback;
        }}
        src={url || fallback}
        onError={(event) => {
          const image = event.currentTarget;
          if (image.getAttribute('src') === fallback) return;
          image.onerror = null;
          image.src = fallback;
        }}
        alt={alt ?? nickname ?? ''}
        loading="eager"
        className="absolute inset-0 size-full object-cover [image-rendering:pixelated]"
        {...props}
      />
    </span>
  );
}
