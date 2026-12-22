import { spriteContent } from '@/shared/types/gen/icon/sprite.content.gen';

/** Inline icon symbols once per document; icons reference them by fragment. */
export function Sprite() {
  return (
    <div
      aria-hidden="true"
      className="wiki-sprite"
      dangerouslySetInnerHTML={{ __html: spriteContent }}
    />
  );
}
