import { createEffect, For, on, onCleanup, onMount } from "solid-js";
import { tv } from "tailwind-variants";
import { createIdeas, selectedKeyAtom } from "../(models)/gameplay.model";
import { Icon } from "@/shared/ui/icon";
import { atom } from "@reatom/framework";
import { useAtomAccessor } from "@/shared/lib/utils";
import { reatomComponent } from "@/shared/lib/reatom";
import { translate } from "@/shared/locales/helpers";

const navigationBadge = tv({
  base: `snap-start justify-center cursor-pointer whitespace-nowrap px-3 py-2
    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`,
  variants: {
    variant: {
      unselected: "raised-slot text-neutral-700 hover:text-neutral-950",
      selected: `raised-slot relative font-semibold text-neutral-950
        after:absolute after:inset-x-2 after:bottom-1 after:h-0.5 after:bg-neutral-800`,
    },
  },
});

export const previewCard = tv({
  base: `relative flex w-full overflow-hidden transparent-achievement-panel
    min-h-80 sm:min-h-96 lg:min-h-115 lg:max-w-5xl`,
});

export const previewText = tv({
  base: `relative z-1 flex flex-col justify-center gap-3 p-5 sm:p-7 lg:w-3/4 lg:p-10`,
});

const arrowButton = tv({
  base: `raised-slot-button flex size-11 shrink-0 cursor-pointer items-center justify-center
    text-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2
    focus-visible:outline-white disabled:pointer-events-none disabled:opacity-40`,
});

const getIsActiveAtom = (id: number) => atom((ctx) => ctx.spy(selectedKeyAtom) === id);

const IdeasItem = reatomComponent<{
  idx: number,
  title: string,
  motion?: boolean,
  ref: (el: HTMLButtonElement) => void
}>(
  ({ ctx, ...props }) => {
    const isActive = useAtomAccessor(getIsActiveAtom(props.idx));

    return (
      <button
        ref={props.ref}
        type="button"
        role="tab"
        id={`feature-tab-${props.idx}`}
        aria-selected={isActive()}
        aria-controls="feature-panel"
        tabindex={isActive() ? 0 : -1}
        data-state={isActive() ? "active" : "inactive"}
        onClick={() => selectedKeyAtom(ctx, props.idx)}
        class={`${navigationBadge({ variant: isActive() ? "selected" : "unselected" })}${props.motion ? " v2-ideas-tab" : ""}`}
      >
        <span class="truncate">{props.title}</span>
      </button>
    );
  },
  "IdeasItem",
);

export const IdeasNav = reatomComponent<{ motion?: boolean }>(({ ctx, motion = false }) => {
  const selected = useAtomAccessor(selectedKeyAtom);
  const ideas = createIdeas();
  const tabs: HTMLButtonElement[] = [];
  let strip: HTMLDivElement | undefined;
  let indicator: HTMLSpanElement | undefined;

  const placeIndicator = () => {
    if (!motion || !strip || !indicator) return;
    const tab = tabs[selected()];
    if (!tab) return;
    indicator.style.transform = `translate3d(${tab.offsetLeft}px, 0, 0) scaleX(${tab.offsetWidth})`;
    indicator.style.opacity = "1";
  };

  const focusTab = (index: number) => {
    selectedKeyAtom(ctx, index);
    ctx.schedule(() => tabs[index]?.focus());
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const last = ideas.length - 1;
    const current = selected();

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        focusTab(current === last ? 0 : current + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        focusTab(current === 0 ? last : current - 1);
        break;
      case "Home":
        event.preventDefault();
        focusTab(0);
        break;
      case "End":
        event.preventDefault();
        focusTab(last);
        break;
    }
  };

  // Scroll only the tab strip. `scrollIntoView` also moves the page, which made
  // the landing jump to this section on load.
  createEffect(on(selected, (index) => {
    const tab = tabs[index];
    const list = tab?.parentElement;
    if (!tab || !list) return;

    const tabRect = tab.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    const left = list.scrollLeft + (tabRect.left - listRect.left)
      - (list.clientWidth - tab.clientWidth) / 2;

    list.scrollTo({ left, behavior: "smooth" });
    placeIndicator();
  }, { defer: true }));

  onMount(() => {
    if (!motion) return;

    placeIndicator();

    const observer = new ResizeObserver(() => placeIndicator());
    if (strip) observer.observe(strip);
    for (const tab of tabs) if (tab) observer.observe(tab);
    void document.fonts?.ready.then(() => placeIndicator(), () => undefined);

    onCleanup(() => observer.disconnect());
  });

  return (
    <div
      class="flex w-full items-center justify-center gap-2 lg:max-w-5xl"
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        class={arrowButton()}
        aria-label={translate["features.prev"]()}
        onClick={() => selectedKeyAtom.prev(ctx)}
      >
        <Icon name="sprite:arrow-left" class="size-5" />
      </button>
      <div
        ref={(el) => (strip = el)}
        role="tablist"
        aria-label={translate["features.title"]()}
        aria-orientation="horizontal"
        class={`flex min-w-0 max-w-[calc(100vw-8.5rem)] snap-x items-center gap-1
          overflow-x-auto scrollbar scrollbar-h-0 scrollbar-thumb-neutral-900 ${motion ? "relative" : ""}`}
      >
        <For each={ideas}>
          {(idea, idx) => (
            <IdeasItem
              idx={idx()}
              title={idea.tabTitle}
              motion={motion}
              ref={(el) => (tabs[idx()] = el)}
            />
          )}
        </For>
        {motion ? (
          <span ref={(el) => (indicator = el)} class="v2-ideas-indicator" aria-hidden="true" />
        ) : null}
      </div>
      <button
        type="button"
        class={arrowButton()}
        aria-label={translate["features.next"]()}
        onClick={() => selectedKeyAtom.next(ctx)}
      >
        <Icon name="sprite:arrow-right" class="size-5" />
      </button>
      <span class="hidden min-w-12 text-center text-sm tabular-nums text-neutral-400 sm:block">
        {selected() + 1} / {ideas.length}
      </span>
    </div>
  );
}, "IdeasNav");

