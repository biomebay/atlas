import { atom, spawn } from "@reatom/framework";
import { tv } from "tailwind-variants";
import { reatomComponent, useUpdate } from "@reatom/npm-react";
import { Skeleton } from "@/shared/ui/skeleton";
import { Typography } from "@/shared/ui/typography"
import React from "react";
import { Icon, type IconName } from "@/shared/ui/icon"
import { pageState } from "@/shared/models/page-context.model";
import { Button } from "@/shared/ui/button";
import {
  currentSkinAtom,
  type SkinAnimationType, skinModel, type SkinVariant, type SkinsHistory
} from "../models/skin.model";
import { getStaticImage } from "@/shared/lib/helpers";
import { translate } from "@/shared/locales/helpers";
import { dayjs } from "@/shared/lib/dayjs";
import { ReactSkinview3d } from "react-skinview3d"
import { ClientOnly } from "vike-react/ClientOnly"
import { appState } from "@/shared/models/app/index.model";
import { isIdentityAtom } from "../models/player.model";
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model";
import { Dialog, DialogTitle } from "@ark-ui/react/dialog";
import { Portal } from "@ark-ui/react/portal";
import { dialogVariant } from "@/shared/ui/dialog";
import { Noop } from "@/shared/ui/noop";
import { appearanceState } from "../../settings/models/settings-appearance.model";

const {
  getIsSelectSkinAtom,
  getSkinVariantIsActiveAtom,
  skinSubmitIsDisabledAtom,
  getIsUploadAvailableAtom,
  skins,
  skinsState,
  skin,
  SKIN_VARIANTS
} = skinModel()

const SkinRenderSkeleton = () => (
  <div className="flex items-center justify-center px-6 w-full rounded-lg h-97.5">
    <Skeleton className="w-full h-full" />
  </div>
)

const SkinRender = reatomComponent(({ ctx }) => {
  useUpdate(skins.init, []);

  if (!ctx.spy(pageState.isClientside) || ctx.spy(skins.fetch.statusesAtom).isPending) {
    return <SkinRenderSkeleton />;
  }

  const skinData = ctx.spy(skinsState.preview);
  if (!skinData) return (
    <div className="flex items-center h-97.5 justify-center overflow-hidden w-full">
      <Noop title={translate["player.skin.nothing"]()} />
    </div>
  )

  const staticSkin = ctx.spy(appearanceState.staticSkin)
  const hardware = ctx.spy(appState.inited.hardwaveIsEnabled)

  return (
    <div className="flex items-center h-97.5 justify-center overflow-hidden w-full">
      {staticSkin && skinData.skin_head_url && (
        <img
          src={skinData.skin_head_url}
          width={192}
          height={192}
          alt=""
          draggable={false}
          className="size-48 select-none"
        />
      )}
      {staticSkin && !skinData.skin_head_url && (
        <Noop title={translate["player.skin.nothing"]()} />
      )}
      {!staticSkin && hardware && (
        <ClientOnly fallback={<SkinRenderSkeleton />}>
          {skinData.skin_url && (
            <ReactSkinview3d
              skinUrl={skinData.skin_url}
              height="390"
              width="300"
              options={{ zoom: 0.8 }}
              onReady={({ viewer }) => skin.animation.viewer(ctx, viewer)}
            />
          )}
        </ClientOnly>
      )}
      {!staticSkin && !hardware && (
        <div className="flex w-full px-2 py-6 items-center justify-center h-full">
          <Typography color="gray" className="text-lg truncate text-center whitespace-pre-wrap">
            {translate["player.skin.hardware-off"]()}
          </Typography>
        </div>
      )}
    </div>
  );
}, "SkinRender")

const skinControlInputAtom = atom<HTMLInputElement | null>(null, "skinControlInput")
const skinControlDragAtom = atom(false, "skinControlDrag")

const skinHeadVariant = tv({
  base: `flex items-center select-none justify-center *:rounded-lg p-0.5
    aspect-square rounded-lg overflow-hidden cursor-pointer border-2`,
  variants: {
    status: {
      active: "border-green-600",
      inactive: "border-neutral-600"
    },
    variant: {
      default: "border-2",
      unbordered: "border-none"
    },
    size: {
      small: "w-12 h-12",
      medium: "w-32 h-32"
    }
  },
  defaultVariants: {
    status: "inactive",
    size: "small",
    variant: "default"
  }
})

const SKINS_HISTORY_AVATAR_SIZES = [128, 36]

const SkinsHistoryItem = reatomComponent<SkinsHistory & {
  variant: "mobile" | "desktop"
}>(({
  ctx, variant, skin_head_url, skin_url,
  skin_identifier: identifier, skin_variant, timestamp
}) => {
  if (!skin_head_url) return null;

  const currentSkin = ctx.spy(currentSkinAtom)?.identifier;
  const previewSkin = ctx.spy(skinsState.preview)?.identifier;
  const activeSkin = previewSkin ?? currentSkin;
  const isIdentity = ctx.spy(isIdentityAtom);
  const canRemove = isIdentity && identifier.toLowerCase().startsWith("sr-");
  const isRemoving = ctx.spy(skins.remove.statusesAtom).isPending;

  const handleClick = () => {
    skinsState.preview(ctx, {
      identifier,
      skin_url: skin_url ?? null,
      skin_head_url: skin_head_url ?? null
    })
  }

  const handleRemove = () => {
    alertDialog.open(ctx, {
      title: translate["player.skin.delete.title"](),
      description: translate["player.skin.delete.description"](),
      confirmLabel: translate["player.skin.delete.confirm"](),
      onConfirm: () => skins.remove(ctx, identifier),
      errorAtom: skins.remove.errorAtom,
    })
  }

  const status = activeSkin?.toLowerCase() === identifier.toLowerCase()
    ? "active"
    : "inactive"

  const changedAt = dayjs(timestamp * 1000).format("DD.MM.YYYY HH:mm")

  return (
    <div className="relative group">
      <button
        type="button"
        className={`${skinHeadVariant({ status, size: "small" })} bg-transparent`}
        onClick={handleClick}
        title={changedAt}
        aria-label={`${identifier}, ${changedAt}`}
      >
        <Avatar
          src={skin_head_url}
          width={variant === 'mobile' ? SKINS_HISTORY_AVATAR_SIZES[0] : SKINS_HISTORY_AVATAR_SIZES[1]}
          height={variant === 'mobile' ? SKINS_HISTORY_AVATAR_SIZES[0] : SKINS_HISTORY_AVATAR_SIZES[1]}
        />
      </button>
      {canRemove && (
        <button
          type="button"
          className="absolute -top-1 -right-1 z-10 flex size-5 items-center justify-center rounded-full
            border border-neutral-700 bg-neutral-900 text-neutral-400 opacity-100 lg:opacity-0
            transition-opacity lg:group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-50"
          onClick={(event) => {
            event.stopPropagation()
            handleRemove()
          }}
          disabled={isRemoving}
          title={translate["player.skin.delete.title"]()}
          aria-label={translate["player.skin.delete.title"]()}
        >
          <Icon name="sprite:trash" className="size-3" />
        </button>
      )}
    </div>
  )
}, "SkinsHistoryItem")

const SkinsHistoryListSkeleton = () => {
  return (
    <>
      <div className={skinHeadVariant({ status: "active" })}>
        <Skeleton className="h-full w-full" />
      </div>
      <div className={skinHeadVariant({ status: "inactive" })}>
        <Skeleton className="h-full w-full" />
      </div>
      <div className={skinHeadVariant({ status: "inactive" })}>
        <Skeleton className="h-full w-full" />
      </div>
    </>
  )
}

const SkinsHistoryList = reatomComponent<{ variant: "mobile" | "desktop" }>(({ ctx, variant }) => {
  if (!ctx.spy(pageState.isClientside) || ctx.spy(skins.fetch.statusesAtom).isPending) {
    return <SkinsHistoryListSkeleton />
  }

  const data = ctx.spy(skins.fetch.dataAtom)
  if (!data) return null;

  // The API dedupes case-insensitively; this guards older cached payloads.
  const unique = new Map<string, SkinsHistory>()

  for (const item of data) {
    const key = item.skin_identifier.toLowerCase()
    if (!unique.has(key)) unique.set(key, item)
  }

  return Array.from(unique.values()).map(item => (
    <SkinsHistoryItem
      key={item.skin_identifier}
      variant={variant}
      skin_head_url={item.skin_head_url}
      skin_identifier={item.skin_identifier}
      skin_url={item.skin_url}
      skin_variant={item.skin_variant}
      timestamp={item.timestamp}
    />
  ))
}, "SkinsHistoryList")

const SkinMainHeadSkeleton = () => (
  <div className={skinHeadVariant({ status: "active", size: "medium", variant: "unbordered" })}>
    <Skeleton className="h-full w-full" />
  </div>
)

const FALLBACK_AVATAR = getStaticImage("fallback/steve_head.png");

const Avatar = reatomComponent<{ width: number, height: number, src: string }>(({ ctx, src, ...props }) => {
  return (
    <img
      src={src || FALLBACK_AVATAR}
      alt=""
      onError={(event) => { event.currentTarget.src = FALLBACK_AVATAR }}
      {...props}
    />
  )
}, "Avatar")

const SkinMainHead = reatomComponent(({ ctx }) => {
  if (!ctx.spy(pageState.isClientside) || ctx.spy(skins.fetch.statusesAtom).isPending) {
    return <SkinMainHeadSkeleton />
  }

  const data = ctx.spy(skinsState.preview)
  if (!data) return null;

  return (
    <div className={skinHeadVariant({ status: "active", size: "medium", variant: "unbordered" })}>
      <Avatar src={data.skin_head_url!} width={128} height={128} />
    </div>
  )
}, "SkinMainHead")

const skinControlVariants = tv({
  base: `flex items-center justify-center cursor-pointer
    border border-neutral-800 rounded-xl min-w-10 min-h-10 h-10 w-10`,
  variants: {
    variant: {
      default: "bg-transparent",
      active: "bg-neutral-700/80"
    }
  },
  defaultVariants: {
    variant: "default"
  }
})

const SkinVariantItem = reatomComponent<{ variant: SkinVariant }>(({ ctx, variant }) => {
  return (
    <Button
      onClick={() => skinsState.control.variant(ctx, variant)}
      background={ctx.spy(getSkinVariantIsActiveAtom(variant)) ? "white" : "default"}
      className="flex items-center h-10 capitalize tracking-6 text-sm justify-center w-full"
      aria-pressed={ctx.spy(getSkinVariantIsActiveAtom(variant))}
    >
      {translate[variant === "classic" ? "player.skin.variants.classic" : "player.skin.variants.slim"]()}
    </Button>
  )
}, "SkinVariantItem")

const va = tv({
  base: `flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl
    border-2 border-dashed border-neutral-800 px-4 py-6 text-center duration-150
    hover:border-neutral-700 hover:bg-neutral-800/40`
})

const SelectedSkinData = reatomComponent(({ ctx }) => {
  if (ctx.spy(skins.control.setupSkinData.statusesAtom).isPending) {
    return (
      <div className={va()}>
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <div className='flex flex-col gap-1'>
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-2 w-16" />
            </div>
          </div>
          <Skeleton className="h-8 w-8" />
        </div>
      </div>
    )
  }

  const data = ctx.spy(skinsState.control.fileData)
  if (!data) return null;

  const size = data.size >= 1024 * 1024
    ? `${(data.size / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(data.size / 1024))} KB`

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl
      border border-neutral-800 bg-neutral-800/40 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <img
          src={data.url}
          draggable={false}
          width={48}
          height={48}
          alt=""
          className="size-12 shrink-0 rounded-lg bg-neutral-900 object-contain"
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <Typography className="truncate text-sm font-semibold">
            {data.name}
          </Typography>
          <Typography color="gray" className="text-xs">{size}</Typography>
        </div>
      </div>
      <button
        type="button"
        onClick={() => skinsState.control.file.reset(ctx)}
        aria-label={translate["player.skin.upload.remove"]()}
        title={translate["player.skin.upload.remove"]()}
        className="flex size-8 shrink-0 items-center justify-center rounded-lg
          text-neutral-400 duration-150 hover:bg-neutral-800 hover:text-neutral-100"
      >
        <Icon name="sprite:x" className="size-4" />
      </button>
    </div>
  )
}, "SelectedSkinData")

const SkinControlInput = reatomComponent(({ ctx }) => {
  const drag = ctx.spy(skinControlDragAtom);

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    skinControlDragAtom(ctx, true);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    skinControlDragAtom(ctx, false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    void spawn(ctx, (sCtx) => skinsState.control.file(sCtx, file))
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target || !e.target.files) return;

    const file = e.target.files[0];
    if (!file) return;

    spawn(ctx, (sCtx) => skinsState.control.file(sCtx, file))
  }

  return (
    <>
      <input
        ref={(el) => { skinControlInputAtom(ctx, el) }}
        onChange={onChange}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
      />
      <button
        type="button"
        onClick={() => ctx.get(skinControlInputAtom)?.click()}
        onDragOver={onDragOver}
        onDragLeave={() => skinControlDragAtom(ctx, false)}
        onDrop={onDrop}
        aria-label={translate["player.skin.upload.drop"]()}
        className={va({
          className: drag ? "border-green-600/60 bg-neutral-800/60" : ""
        })}
      >
        <div className="flex size-10 items-center justify-center rounded-xl
          border border-neutral-800 bg-neutral-900">
          <Icon name="sprite:upload" className="size-5 text-neutral-400" />
        </div>
        <Typography className="text-sm font-semibold">
          {translate["player.skin.upload.drop"]()}
        </Typography>
      </button>
    </>
  )
}, 'SkinControlInput')

const SkinControlContent = reatomComponent(({ ctx }) => {
  const error = ctx.spy(skinsState.control.fileError)

  return (
    <div className="flex flex-col gap-2 w-full">
      {ctx.spy(skinsState.control.file) ? <SelectedSkinData /> : <SkinControlInput />}
      {error && (
        <Typography
          role="alert"
          className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300"
        >
          {translate["player.skin.errors.invalid-file"]()}
        </Typography>
      )}
    </div>
  )
}, "SkinControlContent")

const SkinControlChangeSubmit = reatomComponent(({ ctx }) => {
  return (
    <Button
      disabled={ctx.spy(skinSubmitIsDisabledAtom)}
      onClick={() => spawn(ctx, (spawnCtx) => skins.control.change(spawnCtx))}
      background="white"
      className="w-full text-sm font-semibold"
      withSpinner={true}
      isLoading={ctx.spy(skins.control.change.statusesAtom).isPending}
    >
      {translate["player.skin.upload.submit"]()}
    </Button>
  )
}, "SkinControlChangeSubmit")

const SkinSelectVariant = () => {
  return (
    <div className="flex w-full items-center gap-2">
      {SKIN_VARIANTS.map((d) => <SkinVariantItem key={d} variant={d} />)}
    </div>
  )
}

type SkinControlLayout = "icon" | "bar"

const skinControlBarClass = "h-11 flex-1 gap-2 text-sm font-semibold"

const SkinControlChangeSkin = reatomComponent<{ layout?: SkinControlLayout }>(({ ctx, layout = "icon" }) => {
  const isVisible = ctx.spy(getIsUploadAvailableAtom)
  if (!isVisible) return null;

  const steps = [
    {
      title: translate["player.skin.upload.step-file"](),
      description: translate["player.skin.upload.step-file-desc"](),
      content: <SkinControlContent />,
    },
    {
      title: translate["player.skin.upload.step-variant"](),
      description: null,
      content: <SkinSelectVariant />,
    },
  ]

  return (
    <Dialog.Root
      open={ctx.spy(skinsState.control.isOpen)}
      onOpenChange={v => skinsState.control.isOpen(ctx, v.open)}
    >
      <Dialog.Trigger asChild>
        {layout === "bar" ? (
          <Button
            background="default"
            className={skinControlBarClass}
            aria-label={translate["player.skin.upload.title"]()}
          >
            <Icon name="sprite:upload" className="size-4" />
            {translate["player.skin.upload.title"]()}
          </Button>
        ) : (
          <Button
            className={skinControlVariants({ variant: "default", className: "p-0 hover:bg-neutral-800" })}
            aria-label={translate["player.skin.upload.title"]()}
            title={translate["player.skin.upload.title"]()}
          >
            <Icon name="sprite:upload" className="size-4" />
          </Button>
        )}
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop className={dialogVariant.backdrop()} />
        <Dialog.Positioner className={dialogVariant.positioner()}>
          <Dialog.Content className={dialogVariant.content(
            "max-h-[90dvh] items-stretch justify-start p-0 sm:max-w-md"
          )}>
            <div className="flex items-start justify-between gap-3
              border-b border-neutral-800 p-4 pr-12">
              <DialogTitle className={dialogVariant.title("text-left")}>
                {translate["player.skin.upload.title"]()}
              </DialogTitle>
              <Dialog.CloseTrigger
                className={dialogVariant.close()}
                aria-label={translate["player.skin.upload.close"]()}
              >
                <Icon name="sprite:x" className="size-4" />
              </Dialog.CloseTrigger>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
              {steps.map((step, idx) => (
                <div key={idx} className="flex flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center
                      rounded-full bg-neutral-800 text-xs font-semibold text-neutral-300">
                      {idx + 1}
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <Typography className="text-sm font-semibold leading-5">
                        {step.title}
                      </Typography>
                      {step.description && (
                        <Typography color="gray" className="text-xs">
                          {step.description}
                        </Typography>
                      )}
                    </div>
                  </div>
                  {step.content}
                </div>
              ))}
            </div>
            <div className="border-t border-neutral-800 p-4">
              <SkinControlChangeSubmit />
            </div>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}, 'SkinControlChangeSkin')

const SkinSetButton = reatomComponent<{ layout?: SkinControlLayout }>(({ ctx, layout = "icon" }) => {
  const isVisible = ctx.spy(getIsSelectSkinAtom)
  if (!isVisible) return null;

  if (layout === "bar") {
    return (
      <Button
        background="default"
        className={skinControlBarClass}
        onClick={() => skins.control.set(ctx)}
        disabled={ctx.spy(skins.control.set.statusesAtom).isPending}
        aria-label={translate["player.skin.select"]()}
        withSpinner={true}
        isLoading={ctx.spy(skins.control.set.statusesAtom).isPending}
      >
        <Icon name="sprite:plus" className="size-4" />
        {translate["player.skin.select"]()}
      </Button>
    )
  }

  return (
    <Button
      className={skinControlVariants({ variant: "default", className: "p-0 hover:bg-neutral-800" })}
      onClick={() => skins.control.set(ctx)}
      disabled={ctx.spy(skins.control.set.statusesAtom).isPending}
      aria-label={translate["player.skin.select"]()}
      title={translate["player.skin.select"]()}
    >
      <Icon name="sprite:plus" className="size-4" />
    </Button>
  )
}, "SkinSetButton")

const SkinControlRotate = reatomComponent(({ ctx }) => {
  const variant = ctx.spy(skin.animation.isRotate) ? "active" : "default"

  return (
    <button
      type="button"
      key="rotate"
      onClick={() => skin.animation.isRotate(ctx, (state) => !state)}
      aria-label={translate["player.skin.controls.rotate"]()}
      className={skinControlVariants({ variant })}
    >
      <Icon name="sprite:rotate" className="size-4" />
    </button>
  )
}, "SkinControlRotate")

const SKIN_ANIMATIONS: { animation: SkinAnimationType; icon: IconName }[] = [
  { animation: "idle", icon: "sprite:man" },
  { animation: "run", icon: "sprite:run", },
  { animation: "flying", icon: "sprite:butterfly" },
];

const SKIN_ANIMATION_LABELS = {
  idle: "player.skin.controls.idle",
  run: "player.skin.controls.run",
  flying: "player.skin.controls.flying",
} as const

const SkinControlsListItem = reatomComponent<typeof SKIN_ANIMATIONS[number]>(({ ctx, animation, icon }) => {
  const variant = (animation: typeof SKIN_ANIMATIONS[number]["animation"]) => ctx.spy(skin.animation.type) === animation
    ? "active" : "default"

  return (
    <button
      type="button"
      onClick={() => skin.animation.type(ctx, animation)}
      aria-label={translate[SKIN_ANIMATION_LABELS[animation]]()}
      className={skinControlVariants({ variant: variant(animation) })}
    >
      <Icon name={icon} className="size-4" />
    </button>
  )
}, "SkinControlsListItem")

const SkinControlsList = () =>
  SKIN_ANIMATIONS.map((control, i) => <SkinControlsListItem key={i} {...control} />)

const SkinAnimationControls = reatomComponent(({ ctx }) => {
  if (ctx.spy(appearanceState.staticSkin)) return null

  return (
    <>
      <SkinControlsList />
      <SkinControlRotate />
    </>
  )
}, "SkinAnimationControls")

export const PlayerSkin = () => {
  return (
    <div className="flex flex-col h-full gap-4 w-full">
      <div
        className="flex flex-col justify-between w-full
          lg:min-h-112.5 lg:border lg:border-neutral-600 rounded-xl"
      >
        <div className="flex flex-col order-last lg:order-first py-4 items-center gap-2 w-full h-full">
          <div className="hidden lg:flex w-full">
            <SkinRender />
          </div>
          <div className="flex items-center justify-center gap-2 w-full h-full">
            <SkinsHistoryList variant="desktop" />
          </div>
        </div>
        <div className="flex lg:hidden lg:order-last flex-col items-center gap-3 w-full">
          <SkinMainHead />
          <div className="flex items-center gap-2 w-full">
            <SkinControlChangeSkin layout="bar" />
            <SkinSetButton layout="bar" />
          </div>
        </div>
      </div>
      <div className="hidden lg:flex flex-col items-center w-full justify-center gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center gap-1 w-full">
            <SkinAnimationControls />
          </div>
          <div className='flex items-center gap-1'>
            <SkinControlChangeSkin />
            <SkinSetButton />
          </div>
        </div>
      </div >
    </div>
  )
}
