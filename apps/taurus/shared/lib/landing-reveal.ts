/** One-shot [data-v2-reveal] observer; elements stay visible without JS. */

const REVEAL_SELECTOR = "[data-v2-reveal]";
const REVEAL_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const REVEAL_DURATION = 420;
const REVEAL_STAGGER = 55;
const REVEAL_MAX_STAGGER_STEPS = 4;

export type LandingRevealController = {
  cancel: () => void;
  dispose: () => void;
};

const NOOP_CONTROLLER: LandingRevealController = {
  cancel: () => undefined,
  dispose: () => undefined,
};

export function createLandingReveal(root: HTMLElement, isEditing: () => boolean): LandingRevealController {
  if (typeof window === "undefined" || typeof IntersectionObserver !== "function") return NOOP_CONTROLLER;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const seen = new WeakSet<Element>();
  const active = new Set<Animation>();
  let scanFrame = 0;
  let observer: IntersectionObserver | undefined;

  const cancelAll = (): void => {
    for (const animation of active) {
      active.delete(animation);
      try {
        animation.cancel();
      } catch {
        // Element may already be detached after a route change.
      }
    }
  };

  const reveal = (element: HTMLElement, delay: number): void => {
    if (typeof element.animate !== "function") return;

    const animation = element.animate(
      [
        { opacity: 0, transform: "translate3d(0, 14px, 0)" },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { duration: REVEAL_DURATION, delay, easing: REVEAL_EASE, fill: "both" },
    );
    active.add(animation);

    const clear = (): void => {
      active.delete(animation);
      try {
        animation.cancel();
      } catch {
        // Cancellation may race unmount.
      }
    };

    void animation.finished.then(clear, clear);
  };

  const handleEntries: IntersectionObserverCallback = (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      const element = entry.target;
      observer?.unobserve(element);
      if (isEditing() || reduce.matches) continue;

      const parent = element.parentElement;
      const siblings = parent
        ? Array.from(parent.children).filter((child) => child.hasAttribute("data-v2-reveal"))
        : [];
      const index = Math.min(REVEAL_MAX_STAGGER_STEPS, Math.max(0, siblings.indexOf(element)));

      reveal(element as HTMLElement, index * REVEAL_STAGGER);
    }
  };

  const scan = (): void => {
    scanFrame = 0;
    for (const element of root.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)) {
      if (seen.has(element)) continue;
      seen.add(element);
      observer?.observe(element);
    }
  };

  const scheduleScan = (): void => {
    if (scanFrame) return;
    scanFrame = window.requestAnimationFrame(scan);
  };

  observer = new IntersectionObserver(handleEntries, {
    rootMargin: "0px 0px -8% 0px",
    threshold: 0.08,
  });

  const mutation = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes") {
        scheduleScan();
        return;
      }
      if (record.type !== "childList") continue;
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(REVEAL_SELECTOR) || node.querySelector(REVEAL_SELECTOR)) {
          scheduleScan();
          return;
        }
      }
    }
  });
  mutation.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-v2-reveal"],
  });

  const onReducedMotionChange = (): void => {
    if (reduce.matches) cancelAll();
  };
  reduce.addEventListener?.("change", onReducedMotionChange);

  scan();

  return {
    cancel: cancelAll,
    dispose(): void {
      mutation.disconnect();
      observer?.disconnect();
      observer = undefined;
      if (scanFrame) window.cancelAnimationFrame(scanFrame);
      reduce.removeEventListener?.("change", onReducedMotionChange);
      cancelAll();
    },
  };
}
