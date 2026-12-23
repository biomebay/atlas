import { Index, onCleanup, onMount, Show } from "solid-js"
import { useData } from "vike-solid/useData"
import { Carousel } from '@ark-ui/solid/carousel'
import {
  resolveSpawnSlides, setSpawnPage, spawnCarouselState,
} from "../(models)/spawn-carousel.model"
import { carouselVariant } from "@/shared/ui/carousel"
import { Button } from "@/shared/ui/button"
import { useAtomAccessor } from "@/shared/lib/utils"
import { reatomComponent } from "@/shared/lib/reatom"
import { siteEdit } from "@/shared/models/site-edit.model"
import { openAssetPicker } from "@/shared/models/storage.model"
import { getStaticAsset } from "@/shared/lib/helpers"
import { translate } from "@/shared/locales/helpers"
import type { Data } from "../+data"

export const SpawnCarousel = reatomComponent<{ motion?: boolean }>(({ ctx, motion = false }) => {
  const page = useAtomAccessor(spawnCarouselState.page)
  const pageData = useData<Data>()
  const editing = useAtomAccessor(siteEdit.active)
  const editContent = useAtomAccessor(siteEdit.content)
  let rootEl: HTMLDivElement | undefined

  onMount(() => {
    const root = rootEl;
    if (!motion || !root) return;

    const abort = new AbortController();
    let itemGroup: HTMLElement | null = null;
    let indicatorGroup: HTMLElement | null = null;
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
      marker.style.setProperty("--v2-spawn-focus", focus.toFixed(3));
      if (force) marker.style.opacity = "1";
    };

    const measure = () => {
      if (!root || disposed) return;

      itemGroup = root.querySelector<HTMLElement>('[data-part="item-group"]');
      indicatorGroup = root.querySelector<HTMLElement>(".v2-spawn-indicator-group");
      marker = root.querySelector<HTMLElement>(".v2-spawn-marker");
      if (!itemGroup || !indicatorGroup || !marker) return;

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
          return rect.left + rect.width / 2 - indicatorRect.left - indicatorGroup!.clientLeft;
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
    const indicatorNow = root.querySelector<HTMLElement>(".v2-spawn-indicator-group");
    if (indicatorNow) resizeObserver.observe(indicatorNow);

    const mutationObserver = new MutationObserver(scheduleMeasure);
    mutationObserver.observe(root, { childList: true, subtree: true });

    onCleanup(() => {
      disposed = true;
      abort.abort();
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    });
  });

  const editSlides = () => {
    const content = editContent()
    return editing() && content?.kind === "home" ? content.slides : []
  }

  const images = () => editing()
    ? editSlides().map((slide) => ({ src: getStaticAsset(slide.imageKey), alt: slide.alt }))
    : resolveSpawnSlides(pageData?.content ?? null)

  return (
    <div ref={rootEl} class="flex w-full flex-col gap-2">
      <Carousel.Root
        slideCount={images().length}
        class={carouselVariant.root()}
        page={page()}
        allowMouseDrag={!editing()}
        onPageChange={(details) => setSpawnPage(ctx, details.page)}
        loop
        slidesPerPage={1.4}
        snapType="proximity"
        spacing={"16px"}
      >
        <Carousel.ItemGroup class={carouselVariant.itemGroup()}>
          <Index each={images()}>
            {(image, idx) => (
              <Carousel.Item index={idx} class={`${carouselVariant.item()} relative`}>
                <img
                  src={image().src}
                  draggable={false}
                  class="max-h-270 brightness-75"
                  loading="lazy"
                  alt={image().alt}
                />
                <Show when={editing()}>
                  <div class="transparent-achievement-panel absolute top-2 right-2
                    left-2 z-2 flex flex-col gap-1 p-2">
                    <div class="flex items-center gap-1">
                      <input
                        class="w-full border border-dashed border-green-400/45
                        bg-black/40 px-1 text-xs outline-none focus:border-green-400"
                        placeholder={translate["edit.image-key"]()}
                        value={editSlides()[idx]?.imageKey ?? ""}
                        onInput={(event) => siteEdit.setHomeSlide(ctx, idx, { imageKey: event.currentTarget.value })}
                      />
                      <Button
                        class="shrink-0 px-2 py-1 text-[11px]"
                        onClick={() => openAssetPicker(ctx, { kind: "slide", index: idx })}
                      >
                        {translate["edit.picker.open"]()}
                      </Button>
                    </div>
                    <div class="flex items-center gap-1">
                      <input
                        class="w-full border border-dashed border-green-400/45
                        bg-black/40 px-1 text-xs outline-none focus:border-green-400"
                        placeholder={translate["edit.alt"]()}
                        value={editSlides()[idx]?.alt ?? ""}
                        onInput={(event) => siteEdit.setHomeSlide(ctx, idx, { alt: event.currentTarget.value })}
                      />
                      <Button
                        class="shrink-0 px-2 py-1 text-[11px]"
                        disabled={idx === 0}
                        title={translate["edit.up"]()}
                        onClick={() => siteEdit.moveSlide(ctx, idx, -1)}
                      >
                        ↑
                      </Button>
                      <Button
                        class="shrink-0 px-2 py-1 text-[11px]"
                        disabled={idx === images().length - 1}
                        title={translate["edit.down"]()}
                        onClick={() => siteEdit.moveSlide(ctx, idx, 1)}
                      >
                        ↓
                      </Button>
                      <Button
                        class="shrink-0 px-2 py-1 text-[11px]"
                        onClick={() => siteEdit.removeSlide(ctx, idx)}
                      >
                        {translate["edit.remove"]()}
                      </Button>
                    </div>
                  </div>
                </Show>
              </Carousel.Item>
            )}
          </Index>
        </Carousel.ItemGroup>
        <div class="absolute bottom-4 flex items-center justify-center right-0 left-0">
          <Carousel.IndicatorGroup
            class={`${carouselVariant.indicatorGroup()}${motion ? " v2-spawn-indicator-group" : ""}`}
          >
            {motion ? <span class="v2-spawn-marker" aria-hidden="true" /> : null}
            <Index each={images()}>
              {(_, idx) => (
                <Carousel.Indicator class={carouselVariant.indicator()} index={idx} />
              )}
            </Index>
          </Carousel.IndicatorGroup>
        </div>
      </Carousel.Root>
      <Show when={editing()}>
        <Button
          class="w-fit px-3 py-1.5 text-xs"
          onClick={() => siteEdit.addSlide(ctx)}
        >
          {translate["edit.add-slide"]()}
        </Button>
      </Show>
    </div>
  )
}, "SpawnCarousel")
