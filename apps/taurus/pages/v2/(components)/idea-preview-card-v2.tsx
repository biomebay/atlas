import { createEffect, createMemo, For, onCleanup, onMount, Show } from "solid-js";
import { scope, type MotionScope, type Playback } from "@labpics/motion";
import { createVelocityTracker } from "@labpics/motion/gestures";
import { reatomComponent } from "@/shared/lib/reatom";
import { useAtomAccessor } from "@/shared/lib/utils";
import { siteEdit } from "@/shared/models/site-edit.model";
import { siteEditMode } from "@/shared/models/site-edit-mode.model";
import { Typography } from "@/shared/ui/typography";
import { Link } from "@/shared/components/link";
import { createIdeas, selectedKeyAtom, type Idea } from "../../index/(models)/gameplay.model";
import { previewCard, previewText } from "../../index/(components)/gameplay";

const EASE = [0.22, 1, 0.36, 1] as const;
const SLIDE_DURATION = 300;
const COPY_DURATION = 280;
const COPY_DELAY = 60;
const COPY_STAGGER = 45;
const SWIPE_MAX = 72;
const SWIPE_MIN = 42;
const SWIPE_VELOCITY = 350;
const PRELOAD_MARGIN = "320px";

type Slide = {
  idea: Idea;
  logical: number;
  clone: boolean;
  key: string;
};

/** V2-only; cloned edges make swipes wrap, retargeting preserves track position. */
export const IdeaPreviewCardV2 = reatomComponent(({ ctx }) => {
  const selected = useAtomAccessor(selectedKeyAtom);
  const editMode = useAtomAccessor(siteEditMode.active);
  const editDraft = useAtomAccessor(siteEdit.active);
  const isEditing = () => editMode() || editDraft();
  const reducedMotionQuery = typeof window !== "undefined"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : undefined;

  const ideas = createMemo(() => createIdeas());
  const slides = createMemo<Slide[]>(() => {
    const list = ideas();
    if (list.length === 0) return [];

    const first = list[0]!;
    const last = list[list.length - 1]!;
    return [
      { idea: last, logical: list.length - 1, clone: true, key: "clone-last" },
      ...list.map((idea, index) => ({ idea, logical: index, clone: false, key: `idea-${index}` })),
      { idea: first, logical: 0, clone: true, key: "clone-first" },
    ];
  });

  const initialSlide = selected();

  let viewportEl: HTMLDivElement | undefined;
  let trackEl: HTMLDivElement | undefined;
  const slideEls: HTMLElement[] = [];
  let motionScope: MotionScope | undefined;
  let trackPlayback: Playback | undefined;
  let transitionId = 0;
  let width = 0;
  let ready = false;
  let previousSelected = initialSlide;

  const translateXOf = (element: HTMLElement): number => {
    const transform = getComputedStyle(element).transform;
    if (!transform || transform === "none") return 0;
    const match = transform.match(/^matrix(3d)?\((.+)\)$/);
    if (!match) return 0;
    const values = match[2]!.split(",").map(Number);
    return match[1] ? (values[12] ?? 0) : (values[4] ?? 0);
  };

  const snapTrackToRest = (): void => {
    if (!trackEl || !width) return;
    trackPlayback?.stop();
    trackEl.style.transform = `translate3d(${-(selected() + 1) * width}px, 0, 0)`;
  };

  const animateTrackTo = (targetX: number, done?: () => void): void => {
    if (!motionScope || !trackEl) return;
    trackPlayback?.stop();
    const id = ++transitionId;
    const playback = motionScope.animate(trackEl, { x: targetX }, {
      duration: SLIDE_DURATION,
      ease: EASE,
    });
    trackPlayback = playback;
    void playback.finished
      .then((result) => {
        if (id !== transitionId || result.status !== "finished") return;
        done?.();
      })
      .catch(() => undefined);
  };

  const transitionTo = (current: number, previous: number): void => {
    if (!trackEl) return;
    const nextWidth = viewportEl?.clientWidth ?? 0;
    if (!nextWidth) return;
    width = nextWidth;

    if (isEditing() || reducedMotionQuery?.matches === true) {
      transitionId += 1;
      snapTrackToRest();
      return;
    }

    const count = ideas().length;
    if (count === 0) return;

    const next = current === previous + 1 || (previous === count - 1 && current === 0);
    const prev = current === previous - 1 || (previous === 0 && current === count - 1);
    let targetPos = current + 1;
    let jumpTo: number | undefined;

    if (next && previous === count - 1 && current === 0) {
      targetPos = count + 1;
      jumpTo = 1;
    } else if (prev && previous === 0 && current === count - 1) {
      targetPos = 0;
      jumpTo = count;
    }

    animateTrackTo(-targetPos * width, () => {
      if (!trackEl || jumpTo === undefined) return;
      trackEl.style.transform = `translate3d(${-jumpTo * width}px, 0, 0)`;
    });

    if (!jumpTo && motionScope) {
      const copy = slideEls[targetPos]?.querySelector<HTMLElement>("[data-v2-copy]");
      const children = copy ? Array.from(copy.children) : [];
      if (children.length > 0) {
        const playback = motionScope.animate(children, { opacity: [0, 1], y: [8, 0] }, {
          duration: COPY_DURATION,
          delay: COPY_DELAY,
          stagger: COPY_STAGGER,
          ease: EASE,
        });
        void playback.finished.catch(() => undefined);
      }
    }
  };

  createEffect(() => {
    const current = selected();
    if (current === previousSelected) return;
    const previous = previousSelected;
    previousSelected = current;
    if (!ready) return;
    transitionTo(current, previous);
  });

  createEffect(() => {
    if (!isEditing() || !trackEl || !width) return;
    transitionId += 1;
    snapTrackToRest();
  });

  onMount(() => {
    const viewport = viewportEl;
    const track = trackEl;
    if (!viewport || !track) return;

    motionScope = scope(viewport);
    width = viewport.clientWidth;
    snapTrackToRest();
    ready = true;
    previousSelected = selected();

    const resizeObserver = new ResizeObserver(() => {
      const nextWidth = viewport.clientWidth;
      if (!nextWidth || nextWidth === width) return;
      width = nextWidth;
      transitionId += 1;
      snapTrackToRest();
    });
    resizeObserver.observe(viewport);

    const preloadImages = () => {
      for (const idea of ideas()) {
        const image = new Image();
        image.decoding = "async";
        image.src = idea.image;
      }
    };
    const preloadObserver = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      preloadImages();
      preloadObserver.disconnect();
    }, { rootMargin: PRELOAD_MARGIN });
    preloadObserver.observe(viewport);

    const tracker = createVelocityTracker();
    const snapBack = () => {
      if (!width) return;
      animateTrackTo(-(selected() + 1) * width);
    };

    const events = new AbortController();
    let pointerId: number | undefined;
    let dragging = false;
    let dragStartX = 0;
    let dragStartTrackX = 0;

    const pointAt = (event: PointerEvent) => ({
      x: event.clientX,
      y: event.clientY,
      t: event.timeStamp / 1000,
    });

    const releasePointer = (event: PointerEvent) => {
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    };

    const finishDrag = (event: PointerEvent, commit: boolean): void => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      pointerId = undefined;
      releasePointer(event);
      tracker.push(pointAt(event));

      if (!commit) {
        snapBack();
        return;
      }

      const dx = event.clientX - dragStartX;
      const vx = tracker.velocity().vx;
      const threshold = Math.min(SWIPE_MAX, Math.max(SWIPE_MIN, width * 0.18));

      if (dx <= -threshold || vx <= -SWIPE_VELOCITY) {
        selectedKeyAtom.next(ctx);
      } else if (dx >= threshold || vx >= SWIPE_VELOCITY) {
        selectedKeyAtom.prev(ctx);
      } else {
        snapBack();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (pointerId !== undefined || event.button !== 0 || !event.isPrimary) return;
      if (isEditing() || !width || !motionScope || !track) return;
      if (event.target instanceof Element && event.target.closest("a, button, input, textarea, select")) return;

      pointerId = event.pointerId;
      viewport.setPointerCapture(event.pointerId);
      trackPlayback?.stop();
      transitionId += 1;
      dragStartX = event.clientX;
      dragStartTrackX = translateXOf(track);
      dragging = true;
      tracker.reset();
      tracker.push(pointAt(event));
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== pointerId || !track) return;
      tracker.push(pointAt(event));
      if (reducedMotionQuery?.matches === true) return;

      const rawX = dragStartTrackX + (event.clientX - dragStartX);
      const min = dragStartTrackX - width;
      const max = dragStartTrackX + width;
      let nextX = rawX;
      if (nextX < min) nextX = min + (nextX - min) * 0.2;
      else if (nextX > max) nextX = max + (nextX - max) * 0.2;
      track.style.transform = `translate3d(${nextX}px, 0, 0)`;
    };

    const onLostPointerCapture = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      pointerId = undefined;
      snapBack();
    };

    viewport.addEventListener("pointerdown", onPointerDown, { signal: events.signal });
    window.addEventListener("pointermove", onPointerMove, { signal: events.signal, passive: true });
    window.addEventListener("pointerup", (event) => finishDrag(event, true), { signal: events.signal });
    window.addEventListener("pointercancel", (event) => finishDrag(event, false), { signal: events.signal });
    viewport.addEventListener("lostpointercapture", onLostPointerCapture, { signal: events.signal });

    onCleanup(() => {
      ready = false;
      events.abort();
      if (pointerId !== undefined && viewport.hasPointerCapture(pointerId)) viewport.releasePointerCapture(pointerId);
      pointerId = undefined;
      dragging = false;
      resizeObserver.disconnect();
      preloadObserver.disconnect();
      trackPlayback?.stop();
      trackPlayback = undefined;
      motionScope?.dispose();
      motionScope = undefined;
    });
  });

  return (
    <div
      ref={viewportEl}
      id="feature-panel"
      role="tabpanel"
      aria-labelledby={`feature-tab-${selected()}`}
      tabIndex={0}
      class={`${previewCard()} v2-idea-viewport`}
    >
      <div
        ref={trackEl}
        class="v2-idea-track"
        style={{ transform: `translate3d(${-(initialSlide + 1) * 100}%, 0, 0)` }}
      >
        <For each={slides()}>
          {(slide, index) => {
            const current = () => slide.logical === selected();
            const inactive = () => slide.clone || !current();

            return (
              <article
                ref={(element) => {
                  slideEls[index()] = element;
                }}
                class="v2-idea-slide min-h-80 overflow-hidden sm:min-h-96 lg:min-h-115"
                data-active={current() ? "true" : undefined}
                data-v2-clone={slide.clone ? "true" : undefined}
                aria-hidden={inactive() ? "true" : undefined}
                inert={inactive()}
              >
                <img
                  src={slide.idea.image}
                  alt=""
                  width={1920}
                  height={1080}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  class="absolute inset-0 size-full object-cover brightness-55"
                />
                <div
                  class="absolute inset-0
                    max-sm:bg-[linear-gradient(180deg,rgba(10,10,12,.2)_0%,rgba(10,10,12,.55)_45%,rgba(10,10,12,.9)_100%)]
                    sm:bg-[linear-gradient(90deg,rgba(10,10,12,.9)_0%,rgba(10,10,12,.62)_55%,rgba(10,10,12,.18)_100%)]"
                />
                <div class={previewText()} data-v2-copy>
                  <Typography class="text-xl text-shadow-xl sm:text-3xl lg:text-4xl">
                    {slide.idea.title}
                  </Typography>
                  <Typography class="text-base leading-6 text-neutral-100 text-shadow-lg sm:text-lg lg:text-xl">
                    {slide.idea.description}
                  </Typography>
                  <Show when={slide.idea.link}>
                    {(link) => (
                      <Link
                        href={link().href}
                        class="mt-2 w-fit"
                        tabIndex={inactive() ? -1 : undefined}
                      >
                        <span class="button inline-flex items-center px-4 py-2 text-sm font-semibold text-white">
                          {link().title}
                        </span>
                      </Link>
                    )}
                  </Show>
                </div>
              </article>
            );
          }}
        </For>
      </div>
    </div>
  );
}, "IdeaPreviewCardV2");
