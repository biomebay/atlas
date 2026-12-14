import { useState } from "react"
import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { action, onDisconnect, spawn } from "@reatom/framework"
import { toast } from "sonner"
import { Typography } from "@/shared/ui/typography"
import { Icon, type IconName } from "@/shared/ui/icon"
import { Button } from "@/shared/ui/button"
import { Skeleton } from "@/shared/ui/skeleton"
import { ErrorBlock } from "@/shared/ui/error-block"
import { EmptyState } from "@/shared/ui/empty-state"
import { IconLoader } from "@/shared/ui/icon-loader"
import { Dialog } from "@ark-ui/react/dialog"
import { Portal } from "@ark-ui/react/portal"
import { dialogVariant, DialogClose } from "@/shared/ui/dialog"
import { SOCIALS_ICONS } from "@/shared/consts/icons"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import { SettingsCallout, SettingsContentWrapper, SettingsSection } from "./ui"
import { connectionsModel, type ConnectionsAvailablePayload } from "../models/settings-connections.model"
import type { PlayerSocialsItem } from "../../player/models/socials.model"

const {
  getConnectionStatusAtom,
  connections,
  connectionsControl,
  connectionIsProcessingAtom,
  connectionsState,
} = connectionsModel()

const SOCIAL_LABEL_KEYS = {
  discord: "settings.connections.socials.discord",
  telegram: "settings.connections.socials.telegram",
} as const

const socialLabel = (social: string) => {
  const key = SOCIAL_LABEL_KEYS[social as keyof typeof SOCIAL_LABEL_KEYS]

  return key ? translate[key]() : social
}

const socialIcon = (social: string): IconName => SOCIALS_ICONS[social] ?? "sprite:language"

onDisconnect(connectionsState.isOpen, (ctx) => {
  connectionsControl.onClose(ctx)
})

const ConnectionsRetry = reatomComponent<{ onRetry: () => void }>(({ onRetry }) => {
  return (
    <SettingsCallout tone="danger" icon="sprite:x">
      <div className="flex flex-col items-start gap-2">
        <Typography className="text-sm">
          {translate["settings.connections.load-error"]()}
        </Typography>
        <Button background="default" size="small" className="text-xs font-semibold" onClick={onRetry}>
          {translate["shared.retry"]()}
        </Button>
      </div>
    </SettingsCallout>
  )
}, "ConnectionsRetry")

const ConnectionsAddDialog = reatomComponent(({ ctx }) => {
  const isOpen = ctx.spy(connectionsState.isOpen)
  const isPending = ctx.spy(connectionsControl.addWrapper.statusesAtom).isPending
  const error = ctx.spy(connectionsControl.addWrapper.errorAtom)
  const payload = ctx.spy(connectionsState.payload)
  const processingSocial = ctx.spy(connectionsState.processingSocial)
  const target = payload?.target ?? processingSocial ?? ""
  const [copied, setCopied] = useState(false)
  const [checking, setChecking] = useState(false)

  const handleOpenChange = ({ open }: { open: boolean }) => {
    if (!open && isPending) return

    connectionsState.isOpen(ctx, open)
  }

  const copyCode = async () => {
    if (!payload) return

    try {
      await navigator.clipboard.writeText(payload.payload)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      toast.success(translate["shared.copy.success"]())
    } catch {
      toast.error(translate["settings.connections.errors.generic"]())
    }
  }

  const checkConnection = () => {
    if (!target || checking) return

    setChecking(true)
    spawn(ctx, async (spawnCtx) => {
      try {
        connections.fetchList.cacheAtom.reset(spawnCtx)
        const list = await connections.fetchList(spawnCtx)

        if (list?.some((item) => item.social === target)) {
          toast.success(translate["settings.connections.connected"]())
          connectionsState.isOpen(spawnCtx, false)
          return
        }

        toast.error(translate["settings.connections.not-connected"]())
      } finally {
        setChecking(false)
      }
    })
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <Portal>
        <Dialog.Backdrop className={dialogVariant.backdrop()} />
        <Dialog.Positioner className={dialogVariant.positioner()} >
          <Dialog.Content className={dialogVariant.content("sm:max-w-md")}>
            <DialogClose />
            <div className="flex w-full flex-col gap-1 pr-10">
              <Dialog.Title className={dialogVariant.title("text-left")}>
                {translate["settings.connections.dialog.title"]({ social: socialLabel(target) })}
              </Dialog.Title>
              <Typography color="gray" className="text-sm">
                {translate["settings.connections.dialog.subtitle"]()}
              </Typography>
            </div>
            <div className="flex w-full flex-col gap-4">
              {isPending && !payload && (
                <div className="flex flex-col items-center gap-2 py-4">
                  <IconLoader />
                  <Typography color="gray" className="text-sm">
                    {translate["settings.connections.dialog.waiting"]()}
                  </Typography>
                </div>
              )}
              {error && !isPending && (
                <div className="flex flex-col gap-2">
                  <ErrorBlock title={error.message} raw />
                  <Button
                    background="default"
                    className="h-8 w-fit text-xs font-semibold"
                    onClick={() => target && connectionsControl.addWrapper(ctx, target)}
                  >
                    {translate["shared.retry"]()}
                  </Button>
                </div>
              )}
              {payload && !isPending && (
                <div className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-800/60 p-4">
                  <Typography className="text-sm font-semibold">
                    {translate["settings.connections.dialog.send-code"]()}
                  </Typography>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="min-w-0 flex-1 break-all rounded-lg bg-neutral-950 px-4 py-2
                      text-xl font-semibold tracking-[0.2em] text-neutral-50 sm:text-2xl sm:tracking-[0.3em]"
                    >
                      {payload.payload}
                    </code>
                    <Button
                      background="default"
                      size="headless"
                      data-sound="copy"
                      aria-label={translate["settings.connections.dialog.copy"]()}
                      title={translate["settings.connections.dialog.copy"]()}
                      className="size-9 shrink-0 rounded-lg"
                      onClick={copyCode}
                    >
                      <Icon name={copied ? "sprite:check" : "sprite:copy"} className="size-4" />
                    </Button>
                  </div>
                  <Typography color="gray" className="text-xs">
                    {translate["settings.connections.dialog.expires"]()}
                  </Typography>
                </div>
              )}
            </div>
            <div className="flex w-full items-center justify-end gap-2 border-t border-neutral-800 pt-4">
              <Button
                background="positive"
                className="font-semibold"
                onClick={checkConnection}
                disabled={!target || isPending || checking}
                withSpinner
                isLoading={checking}
              >
                {translate["settings.connections.dialog.check"]()}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}, "ConnectionsAddDialog")

const ConnectionsAvailableItem = reatomComponent<ConnectionsAvailablePayload[number]>(({ ctx, title, social }) => {
  const isProcessing = ctx.spy(connectionIsProcessingAtom(social))
  const label = socialLabel(social) || title

  return (
    <Button
      title={title}
      aria-label={title}
      disabled={isProcessing}
      onClick={() => connectionsControl.addWrapper(ctx, social)}
      className="relative h-10 gap-2 overflow-hidden rounded-xl bg-neutral-800 px-3 text-sm font-medium"
    >
      {isProcessing && (
        <span className="absolute inset-0 z-1 flex items-center justify-center bg-black/60">
          <Icon name="sprite:loader-2" className="size-4 animate-spin duration-300 text-neutral-50" />
        </span>
      )}
      <Icon name={socialIcon(social)} className="size-5" />
      {label}
    </Button>
  )
}, "ConnectionsAvailableItem")

const ConnectionsAvailableList = reatomComponent(({ ctx }) => {
  if (ctx.spy(connections.fetchAvailable.errorAtom)) {
    return (
      <ConnectionsRetry
        onRetry={() => spawn(ctx, (spawnCtx) => {
          connections.fetchAvailable.cacheAtom.reset(spawnCtx)
          connections.fetchAvailable(spawnCtx)
        })}
      />
    )
  }

  if (ctx.spy(connections.fetchAvailable.statusesAtom).isPending) {
    return (
      <>
        {Array.from({ length: 2 }).map((_, idx) => <Skeleton key={idx} className="h-10 w-32 rounded-xl" />)}
      </>
    )
  }

  const data = ctx.spy(connections.fetchAvailable.dataAtom)

  if (!data) {
    return (
      <EmptyState
        variant="inline"
        title={translate["settings.connections.all-connected"]()}
      />
    )
  }

  return data.map((item) => <ConnectionsAvailableItem key={item.social} {...item} />)
}, "ConnectionsAvailableList")

const ConnectionsListItem = reatomComponent<PlayerSocialsItem>(({ ctx, social, created_at, value }) => {
  const isLoading = ctx.spy(getConnectionStatusAtom(social))

  return (
    <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-neutral-800
      bg-neutral-900/50 p-3"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-neutral-800">
          <Icon name={socialIcon(social)} className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col">
          <Typography className="truncate text-sm font-medium leading-5">
            {socialLabel(social)}
          </Typography>
          <Typography color="gray" className="truncate text-xs leading-4">
            {value}
          </Typography>
          {created_at && (
            <Typography color="gray" className="truncate text-xs leading-4">
              {translate["settings.connections.connected-at"]({
                date: dayjs(created_at).format("DD.MM.YYYY"),
              })}
            </Typography>
          )}
        </div>
      </div>
      <Button
        background="default"
        size="headless"
        aria-label={translate["settings.connections.remove"]()}
        title={translate["settings.connections.remove"]()}
        className="size-9 shrink-0 rounded-lg text-neutral-400 hover:text-red"
        onClick={() => connectionsControl.removeBefore(ctx, social)}
        disabled={isLoading}
      >
        {isLoading
          ? <Icon name="sprite:loader-2" className="animate-spin duration-300" />
          : <Icon name="sprite:x" className="size-4" />}
      </Button>
    </div>
  )
}, "ConnectionsListItem")

const ConnectionsList = reatomComponent(({ ctx }) => {
  if (ctx.spy(connections.fetchList.errorAtom)) {
    return (
      <ConnectionsRetry
        onRetry={() => spawn(ctx, (spawnCtx) => {
          connections.fetchList.cacheAtom.reset(spawnCtx)
          connections.fetchList(spawnCtx)
        })}
      />
    )
  }

  if (ctx.spy(connections.fetchList.statusesAtom).isPending) {
    return (
      <>
        {Array.from({ length: 2 }).map((_, idx) => <Skeleton key={idx} className="h-16 w-full rounded-xl" />)}
      </>
    )
  }

  const data = ctx.spy(connections.fetchList.dataAtom)

  if (!data.length) {
    return <EmptyState variant="inline" title={translate["settings.connections.empty"]()} />
  }

  return data.map((social) => <ConnectionsListItem key={social.social} {...social} />)
}, "ConnectionsList")

const onMainConnections = action((ctx) => {
  connections.fetchAvailable(ctx)
  connections.fetchList(ctx)
})

export const SettingsMainConnections = () => {
  useUpdate(onMainConnections, [])

  return (
    <SettingsContentWrapper
      title={translate["settings.connections.title"]()}
      description={translate["settings.connections.description"]()}
    >
      <div className="flex flex-col gap-8 w-full">
        <SettingsSection
          title={translate["settings.connections.sections.add-connection.title"]()}
          description={translate["settings.connections.sections.add-connection.description"]()}
        >
          <ConnectionsAddDialog />
          <div className="flex flex-wrap items-center gap-2 w-full">
            <ConnectionsAvailableList />
          </div>
        </SettingsSection>
        <SettingsSection
          title={translate["settings.connections.sections.connected.title"]()}
          description={translate["settings.connections.sections.connected.description"]()}
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <ConnectionsList />
          </div>
        </SettingsSection>
      </div>
    </SettingsContentWrapper>
  )
}
