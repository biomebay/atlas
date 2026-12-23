import type { ArtParallaxState } from "@/shared/models/art-parallax.model";

export type ArtParallaxController = {
  dispose: () => void;
};

type PendingPointer = {
  clientX: number;
  clientY: number;
  section: HTMLElement;
};

const NOOP_CONTROLLER: ArtParallaxController = {
  dispose: () => undefined,
};

/** V2-only pointer/rAF helper; no work for touch, reduced-motion or editing. */
export function attachArtParallax(
  root: HTMLElement,
  onUpdate: (state: ArtParallaxState) => void,
  onReset: () => void,
  isDisabled: () => boolean,
): ArtParallaxController {
  if (typeof window === "undefined") return NOOP_CONTROLLER;

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const abort = new AbortController();
  let frame = 0;
  let pending: PendingPointer | null = null;
  let dirty = false;

  const isEnabled = () =>
    finePointer.matches && !reduceMotion.matches && !isDisabled();

  const reset = () => {
    if (frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
    pending = null;
    if (!dirty) return;
    dirty = false;
    onReset();
  };

  const flush = () => {
    frame = 0;
    const event = pending;
    pending = null;
    if (!event || !isEnabled()) return;

    const section = event.section;
    if (!section.isConnected || !root.contains(section)) return;

    const rect = section.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const x = Math.max(
      -1,
      Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2),
    );
    const y = Math.max(
      -1,
      Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2),
    );

    dirty = true;
    onUpdate({ x, y });
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !isEnabled()) {
      reset();
      return;
    }

    const target = event.target instanceof Element ? event.target : null;
    const section = target?.closest("[data-art-parallax]");
    if (!(section instanceof HTMLElement) || !root.contains(section)) {
      reset();
      return;
    }

    const media = section.querySelector(".art-parallax-media");
    if (!media) {
      reset();
      return;
    }

    pending = {
      clientX: event.clientX,
      clientY: event.clientY,
      section,
    };
    if (!frame) frame = window.requestAnimationFrame(flush);
  };

  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== "touch") reset();
  };

  const onPageScroll = () => {
    if (dirty) reset();
  };

  const onMediaChange = () => {
    if (!isEnabled()) reset();
  };

  root.addEventListener("pointermove", onPointerMove, {
    passive: true,
    signal: abort.signal,
  });
  root.addEventListener("pointerleave", onPointerLeave, {
    passive: true,
    signal: abort.signal,
  });
  window.addEventListener("pointercancel", onPointerLeave, {
    passive: true,
    signal: abort.signal,
  });
  window.addEventListener("blur", onPageScroll, { signal: abort.signal });
  window.addEventListener("scroll", onPageScroll, {
    passive: true,
    capture: true,
    signal: abort.signal,
  });
  finePointer.addEventListener?.("change", onMediaChange);
  reduceMotion.addEventListener?.("change", onMediaChange);

  return {
    dispose() {
      abort.abort();
      finePointer.removeEventListener?.("change", onMediaChange);
      reduceMotion.removeEventListener?.("change", onMediaChange);
      reset();
    },
  };
}
