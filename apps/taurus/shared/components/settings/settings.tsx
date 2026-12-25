import { Dialog } from "@ark-ui/solid/dialog";
import { useAtom } from "@reatom/npm-solid-js";
import { Portal } from 'solid-js/web'
import { getStaticObject } from "@/shared/lib/helpers";
import { ChestGuiWindow, chestGuiButtonClass } from "@/shared/ui/chest-gui";
import { layoutSettingsState, layoutSettings } from "./settings.model";
import { translate } from "../../locales/helpers";
import { lazy, onCleanup, onMount, Suspense } from "solid-js";
import { cn, useAtomAccessor } from "@/shared/lib/utils";
import { reatomComponent } from "@/shared/lib/reatom";

const SettingsList = lazy(() => import("./list")
  .then(m => ({ default: m.SettingsList })))

const settingsItemImg = getStaticObject("minecraft", "items/compass.webp")

export const SettingsTrigger = reatomComponent(({ ctx }) => {
  const isOpen = useAtomAccessor(layoutSettingsState.isOpen)

  return (
    <button
      type="button"
      name="open-settings"
      aria-label={translate["settings.trigger"]()}
      onClick={() => layoutSettings.open(ctx)}
      class={`group relative block size-11 shrink-0 cursor-pointer p-1 opacity-90
        outline-none hover:opacity-100
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white
        ${isOpen() ? "pointer-events-none opacity-0" : ""}
      `}
    >
      <img
        src={settingsItemImg}
        alt=""
        draggable={false}
        width={36}
        height={36}
        class="size-full object-contain drop-shadow-[0_2px_2px_rgb(0_0_0/0.55)]"
        style={{ "image-rendering": "pixelated" }}
      />
      <span aria-hidden="true" class="layout-settings-tip">
        {translate["settings.trigger"]()}
      </span>
    </button>
  )
}, "SettingsTrigger")

const LayoutSettingsDialog = () => {
  const [isOpenAtom, setIsOpenAtom] = useAtom(layoutSettingsState.isOpen);

  return (
    <Dialog.Root open={isOpenAtom()} onOpenChange={(details) => setIsOpenAtom(details.open)}>
      <Portal>
        <Dialog.Backdrop class="chest-menu-backdrop fixed inset-0 z-[60] bg-black/65" />
        <Dialog.Positioner class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain p-2">
          <Dialog.Content class="w-full max-w-[352px] outline-none">
            <ChestGuiWindow>
              <div class="flex min-w-0 flex-col gap-1">
                <Dialog.Title class="text-base leading-none text-[#383838]">
                  {translate["settings.title"]()}
                </Dialog.Title>
                <Dialog.Description class="text-[10px] leading-none text-[#5a5a5a]">
                  {translate["settings.hint"]()}
                </Dialog.Description>
              </div>
              <div class="mt-2 flex w-full flex-col">
                <Suspense>
                  <SettingsList />
                </Suspense>
              </div>
              <div class="mt-2 grid">
                <Dialog.CloseTrigger class={cn(chestGuiButtonClass, "w-full")}>
                  {translate["settings.done"]()}
                </Dialog.CloseTrigger>
              </div>
            </ChestGuiWindow>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}

export const LayoutSettings = reatomComponent(({ ctx }) => {
  const isOpen = useAtomAccessor(layoutSettingsState.isOpen)

  onMount(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.defaultPrevented || isOpen()) return

      event.preventDefault()
      layoutSettings.open(ctx)
    }

    window.addEventListener("keydown", onKeyDown)
    onCleanup(() => window.removeEventListener("keydown", onKeyDown))
  })

  return <LayoutSettingsDialog />
}, "LayoutSettings")
