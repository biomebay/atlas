import { Index, onCleanup, onMount } from "solid-js";
import { Carousel } from "@ark-ui/solid/carousel";
import { carouselVariant } from "@/shared/ui/carousel";

type SpawnIndicatorProps = {
  slides: readonly unknown[];
  motion?: boolean;
};

/** V2-only marker: follows the carousel scroll position and indicator centers. */
const attachSpawnIndicator = (
  root: HTMLElement,
  indicatorGroup: HTMLElement,
) => {
  const abort = new AbortController();
  let itemGroup: HTMLElement | null = null;
  let marker: HTMLElement | null = null;
  let scroller: HTMLElement | null = null;
  let snapPoints: number[] = [];
  let centers: number[] = [];
  let frame = 0;
  let disposed = false;

  const update = (force = false) => {
    if (!itemGroup || !marker || !snapPoints.length || !centers.length) return;

    const x = itemGroup.scrollLeft;
    const count = Math.min(snapPoints.length, centers.length);
    let progress = 0;

    if (count > 1) {
      if (x <= snapPoints[0]!) progress = 0;
      else if (x >= snapPoints[count - 1]!) progress = count - 1;
      else {
        for (let index = 0; index < count - 1; index += 1) {
          const left = snapPoints[index]!;
          const right = snapPoints[index + 1]!;
          if (x <= right) {
            const span = right - left;
            progress = index + (span > 0 ? (x - left) / span : 0);
            break;
          }
        }
      }
    }

    const leftIndex = Math.min(count - 1, Math.floor(progress));
    const rightIndex = Math.min(count - 1, leftIndex + 1);
    const t = progress - leftIndex;
    const center = centers[leftIndex]! + (centers[rightIndex]! - centers[leftIndex]!) * t;
    const focus = 1 - Math.min(1, Math.abs(progress - Math.round(progress)) * 2);
    const scaleX = 1 + 1.3 * focus;
    const scaleY = 1 + 0.35 * focus;

    marker.style.transform = `translate3d(${center - 4}px, 0, 0) scale(${scaleX}, ${scaleY})`;
    if (force) marker.style.opacity = "1";
  };

  const measure = () => {
    if (!root || disposed) return;

    itemGroup = root.querySelector<HTMLElement>('[data-part="item-group"]');
    marker = indicatorGroup.querySelector<HTMLElement>(".v2-spawn-marker");
    if (!itemGroup || !marker) return;

    if (scroller !== itemGroup) {
      scroller = itemGroup;
      scroller.addEventListener("scroll", () => update(), { passive: true, signal: abort.signal });
    }

    const groupRect = itemGroup.getBoundingClientRect();
    const maxScroll = Math.max(0, itemGroup.scrollWidth - itemGroup.clientWidth);
    snapPoints = Array.from(itemGroup.querySelectorAll<HTMLElement>('[data-part="item"]'), (item) => {
      const rect = item.getBoundingClientRect();
      const offset = rect.left - groupRect.left + itemGroup!.scrollLeft;
      return Math.max(0, Math.min(maxScroll, offset));
    });

    const indicatorRect = indicatorGroup.getBoundingClientRect();
    centers = Array.from(
      indicatorGroup.querySelectorAll<HTMLElement>('[data-part="indicator"]'),
      (button) => {
        const rect = button.getBoundingClientRect();
        return rect.left + rect.width / 2 - indicatorRect.left - indicatorGroup.clientLeft;
      },
    );

    indicatorGroup.dataset.ready = "true";
    update(true);
  };

  const scheduleMeasure = () => {
    if (frame || disposed) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      measure();
    });
  };

  measure();
  void document.fonts?.ready.then(() => scheduleMeasure(), () => undefined);

  const resizeObserver = new ResizeObserver(scheduleMeasure);
  resizeObserver.observe(root);
  const itemGroupNow = root.querySelector<HTMLElement>('[data-part="item-group"]');
  if (itemGroupNow) resizeObserver.observe(itemGroupNow);
  resizeObserver.observe(indicatorGroup);

  const mutationObserver = new MutationObserver(scheduleMeasure);
  mutationObserver.observe(root, { childList: true, subtree: true });

  return () => {
    disposed = true;
    abort.abort();
    if (frame) cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    mutationObserver.disconnect();
  };
};

export const SpawnCarouselIndicator = (props: SpawnIndicatorProps) => {
  let indicatorWrapEl: HTMLDivElement | undefined;

  onMount(() => {
    if (!props.motion || !indicatorWrapEl) return;

    const indicatorGroup = indicatorWrapEl.querySelector<HTMLElement>(".v2-spawn-indicator-group");
    const root = indicatorGroup?.closest<HTMLElement>('[data-scope="carousel"][data-part="root"]');
    if (!indicatorGroup || !root) return;

    const dispose = attachSpawnIndicator(root, indicatorGroup);
    onCleanup(dispose);
  });

  return (
    <div
      ref={indicatorWrapEl}
      class="absolute bottom-4 flex items-center justify-center right-0 left-0"
    >
      <Carousel.IndicatorGroup
        class={`${carouselVariant.indicatorGroup()}${props.motion ? " v2-spawn-indicator-group" : ""}`}
      >
        {props.motion ? <span class="v2-spawn-marker" aria-hidden="true" /> : null}
        <Index each={props.slides}>
          {(_, idx) => (
            <Carousel.Indicator class={carouselVariant.indicator()} index={idx} />
          )}
        </Index>
      </Carousel.IndicatorGroup>
    </div>
  );
};
