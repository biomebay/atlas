import { Button } from "@/shared/ui/button"
import { Typography } from "@/shared/ui/typography"
import { Dialog } from "@ark-ui/react/dialog"
import { Portal } from "@ark-ui/react/portal"
import { reatomComponent } from "@reatom/npm-react"
import { Icon } from "@/shared/ui/icon"
import { scan, scanReaderModel, scanState } from "../models/settings-devices.model"
import { dialogVariant, DialogClose } from "@/shared/ui/dialog"
import { Scanner } from "@yudiel/react-qr-scanner"
import { authLoginQRIsErrorAtom, qrLogin, qrState } from "../../auth/models/qr.model"
import type { ReactNode } from "react"
import { spawn } from "@reatom/framework"
import { createPortal } from "react-dom"
import { IconLoader } from "@/shared/ui/icon-loader"
import { translate } from "@/shared/locales/helpers"

const ConnectNewVerifyExpiredOrNotfound = () => {
  return (
    <Typography className="text-center text-neutral-400 font-semibold">
      {translate["settings.devices.sections.add-device.token-expired"]()}
    </Typography>
  )
}

const ConnectNewVerifyConfirmed = () => {
  return (
    <div className="flex flex-col gap-4 w-full items-center justify-center">
      <Icon name="sprite:check" className="size-8 text-green-600" />
      <div className="flex flex-col text-sm items-center justify-center w-full">
        <Typography className="font-semibold">
          {translate["settings.devices.sections.add-device.request-confirmed"]()}
        </Typography>
        <Typography color="gray">
          {translate["settings.devices.sections.add-device.request-confirmed-description"]()}
        </Typography>
      </div>
    </div>
  )
}

const ConnectNewVerifyDeclined = () => {
  return (
    <div className="flex flex-col gap-4 w-full items-center justify-center">
      <Icon name='sprite:x' className="size-8 text-red-600" />
      <div className="flex flex-col text-sm items-center justify-center w-full">
        <Typography className="font-semibold">
          {translate["settings.devices.sections.add-device.request-rejected"]()}
        </Typography>
        <Typography color="gray">
          {translate["settings.devices.sections.add-device.request-rejected-description"]()}
        </Typography>
      </div>
    </div>
  )
}

const ConnectNewVerifyIdle = reatomComponent(({ ctx }) => {
  const data = ctx.spy(qrLogin.verify.validateToken.dataAtom)?.result
  if (!data || typeof data === 'boolean') return null;

  const isPending = ctx.spy(qrLogin.verify.decline.statusesAtom).isPending
    || ctx.spy(qrLogin.verify.confirm.statusesAtom).isPending

  const { browser, geo } = data
  const location = [geo.city, geo.country].filter(Boolean).join(", ")

  return (
    <>
      <div className="flex text-base text-neutral-400 w-full text-center leading-5">
        <Typography>
          {translate["settings.devices.new-session.request"]({
            browser,
            location
          })}
        </Typography>
      </div>
      <div className="flex flex-col sm:flex-row mt-4 items-center gap-2 w-full justify-center">
        <Button
          background="positive"
          className="w-full font-semibold"
          onClick={() => spawn(ctx, (spawnCtx) => qrLogin.verify.confirm(spawnCtx))}
          disabled={isPending}
        >
          {translate["settings.devices.sections.add-device.it-is-me"]()}
        </Button>
        <Button
          variant="danger"
          className="w-full font-semibold"
          onClick={() => spawn(ctx, (spawnCtx) => qrLogin.verify.decline(spawnCtx))}
          disabled={isPending}
        >
          {translate["settings.devices.sections.add-device.it-is-not-me"]()}
        </Button>
      </div>
    </>
  )
}, "VerifyIdle")

const VERIFY_COMPONENTS: Record<"idle" | "confirmed" | "declined", ReactNode> = {
  "idle": <ConnectNewVerifyIdle />,
  "confirmed": <ConnectNewVerifyConfirmed />,
  "declined": <ConnectNewVerifyDeclined />
}

const ConnectNewVerifyContent = reatomComponent(({ ctx }) =>
  VERIFY_COMPONENTS[ctx.spy(qrState.verify.status)], "ConnectNewVerifyContent"
)

const ConnectNewVerifyError = () => {
  return (
    <div className="flex flex-col gap-4 w-full items-center justify-center">
      <Icon name="sprite:x" className="text-red size-[22px]" />
      <ConnectNewVerifyExpiredOrNotfound />
    </div>
  )
}

const ConnectNewVerifyLogin = reatomComponent(({ ctx }) => {
  if (ctx.spy(qrLogin.verify.validateToken.statusesAtom).isPending) return <IconLoader />

  const data = ctx.spy(qrLogin.verify.validateToken.dataAtom)
  if (!data) return <ConnectNewVerifyExpiredOrNotfound />

  const isError = ctx.spy(authLoginQRIsErrorAtom)

  return (
    <div className="flex flex-col items-center justify-center gap-4 w-full">
      {isError ? <ConnectNewVerifyError /> : <ConnectNewVerifyContent />}
    </div>
  )
}, "Verify")

const ScanReader = reatomComponent(({ ctx }) => {
  const isStarted = ctx.spy(scanState.isStarted)
  if (!isStarted) return null;

  return createPortal(
    <div className="fixed top-0 bottom-0 right-0 left-0 z-1000 w-full h-dvh bg-neutral-900">
      <div className="absolute right-0 left-0 z-100 w-full flex items-center px-4 justify-between top-4">
        <div className="flex items-center justify-start">
          <button
            type="button"
            aria-label={translate["shared.back"]()}
            className="flex size-10 items-center justify-center rounded-lg
              duration-150 hover:bg-neutral-800"
            onClick={() => scan.stop(ctx)}
          >
            <Icon name="sprite:arrow-left" className="size-6.5" />
          </button>
        </div>
        <div className="flex items-center justify-center">
          <Typography>
            {translate["settings.devices.sections.add-device.scanning-qr"]()}
          </Typography>
        </div>
        <div />
      </div>
      <Scanner
        onScan={(payload) => scanReaderModel.handleScan(ctx, payload)}
        onError={(error) => scanReaderModel.onError(ctx, error)}
        constraints={{
          facingMode: 'environment',
          aspectRatio: 1,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        }}
        components={{
          tracker: (codes, canvasCtx) => scanReaderModel.highlightOnCanvas(codes, canvasCtx),
          torch: true,
          onOff: true,
        }}
      />
    </div>,
    document.body
  )
}, "ScanReader")

const ConnectNewConfirmDialog = reatomComponent(({ ctx }) => {
  return (
    <Dialog.Root
      open={ctx.spy(scanState.confirmDialogIsOpen)}
      onOpenChange={v => scanState.confirmDialogIsOpen(ctx, v.open)}
    >
      <Portal>
        <Dialog.Backdrop className={dialogVariant.backdrop()} />
        <Dialog.Positioner className={dialogVariant.positioner()}>
          <Dialog.Content className={dialogVariant.content("sm:max-w-sm")}>
            <Dialog.Title className={dialogVariant.title()}>
              {translate["settings.devices.sections.add-device.confirming"]()}
            </Dialog.Title>
            <div className="flex items-center justify-center w-full h-full">
              <ConnectNewVerifyLogin />
            </div>
            <DialogClose />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}, "ConnectNewConfirmDialog")

export const ConnectNewSession = reatomComponent(({ ctx }) => {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 w-full">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-neutral-800 text-neutral-300">
          <Icon name="sprite:qrcode" className="size-4" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <Typography className="text-sm font-medium leading-5">
            {translate["settings.devices.sections.add-device.title"]()}
          </Typography>
          <Typography color="gray" className="text-xs leading-4">
            {translate["settings.devices.sections.add-device.description"]()}
          </Typography>
        </div>
      </div>
      <Button
        background="positive"
        className="gap-2 font-semibold w-full"
        onClick={() => scan.start(ctx)}
      >
        <Icon name="sprite:qrcode" className="size-4" />
        {translate["settings.devices.sections.add-device.start"]()}
      </Button>
      <ScanReader />
      <ConnectNewConfirmDialog />
    </div>
  )
}, "ConnectNewSession")
