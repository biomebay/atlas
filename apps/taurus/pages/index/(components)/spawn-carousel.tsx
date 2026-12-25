import { Index, onCleanup, onMount, Show } from "solid-js"
import { useData } from "vike-solid/useData"
import { Carousel } from '@ark-ui/solid/carousel'
import {
  resolveSpawnSlides, setSpawnPage, setSpawnSlidesPerPage, spawnCarouselState,
} from "../(models)/spawn-carousel.model"
import { carouselVariant } from "@/shared/ui/carousel"
import { Button } from "@/shared/ui/button"
import { SpawnCarouselIndicator } from "./spawn-indicator"
import { useAtomAccessor } from "@/shared/lib/utils"
import { reatomComponent } from "@/shared/lib/reatom"
import { siteEdit } from "@/shared/models/site-edit.model"
import { openAssetPicker } from "@/shared/models/storage.model"
import { getStaticAsset } from "@/shared/lib/helpers"
import { translate } from "@/shared/locales/helpers"
import type { Data } from "../+data"

const MOBILE_SPAWN_QUERY = "(max-width: 639px)"
const DESKTOP_SLIDES_PER_PAGE = 1.4

export const SpawnCarousel = reatomComponent<{ motion?: boolean }>(({ ctx, motion = false }) => {
  const page = useAtomAccessor(spawnCarouselState.page)
  const slidesPerPage = useAtomAccessor(spawnCarouselState.slidesPerPage)
  const pageData = useData<Data>()
  const editing = useAtomAccessor(siteEdit.active)
  const editContent = useAtomAccessor(siteEdit.content)

  onMount(() => {
    if (!motion) return;

    const media = window.matchMedia(MOBILE_SPAWN_QUERY)
    const sync = () =>
      setSpawnSlidesPerPage(ctx, media.matches ? 1 : DESKTOP_SLIDES_PER_PAGE)

    sync()
    media.addEventListener("change", sync)
    onCleanup(() => media.removeEventListener("change", sync))
  })

  const editSlides = () => {
    const content = editContent()
    return editing() && content?.kind === "home" ? content.slides : []
  }

  const images = () => editing()
    ? editSlides().map((slide) => ({ src: getStaticAsset(slide.imageKey), alt: slide.alt }))
    : resolveSpawnSlides(pageData?.content ?? null)

  return (
    <div class="flex w-full flex-col gap-2">
      <Carousel.Root
        slideCount={images().length}
        class={carouselVariant.root()}
        page={page()}
        allowMouseDrag={!editing()}
        onPageChange={(details) => setSpawnPage(ctx, details.page)}
        loop
        slidesPerPage={slidesPerPage()}
        snapType="proximity"
        spacing={"16px"}
      >
        <Carousel.ItemGroup class={carouselVariant.itemGroup()}>
          <Index each={images()}>
            {(image, idx) => (
              <Carousel.Item
                index={idx}
                class={`${carouselVariant.item()} relative${motion ? " v2-spawn-slide" : ""}`}
              >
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
        <SpawnCarouselIndicator slides={images()} motion={motion} />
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
