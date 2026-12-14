import { useState } from "react"
import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { QrCode } from "@ark-ui/react/qr-code"
import { spawn } from "@reatom/framework"
import { toast } from "sonner"
import { Button } from "@/shared/ui/button"
import { Icon } from "@/shared/ui/icon"
import { Skeleton } from "@/shared/ui/skeleton"
import { Typography } from "@/shared/ui/typography"
import { qrCodeVariant } from "@/shared/ui/qr-code"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"
import { translate } from "@/shared/locales/helpers"
import {
  SettingsBadge, SettingsCallout, SettingsHint,
} from "./ui"
import {
  SettingsCodeField, SettingsErrorText, SettingsPasswordField, downloadTextFile,
} from "./settings-fields"
import { twoFactor, twoFactorState } from "../models/settings-two-factor.model"

const errorText = (error: unknown, fallback: string) => {
  const message = String(error ?? "")

  if (message.includes("TOO_MANY_REQUESTS")) return translate["settings.security.two-factor.too-many"]()
  if (message.includes("TWO_FACTOR_ALREADY_ENABLED")) return translate["settings.security.two-factor.already-enabled"]()

  return fallback
}

const SetupStep = reatomComponent(({ ctx }) => {
  const setup = ctx.spy(twoFactorState.setup)
  const isPending = ctx.spy(twoFactor.confirm.statusesAtom).isPending
  const error = ctx.spy(twoFactor.confirm.errorAtom)
  const [code, setCode] = useState("")
  const [copied, setCopied] = useState(false)

  if (!setup) return null

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (code.length !== 6) return
    spawn(ctx, (spawnCtx) => twoFactor.confirm(spawnCtx, code))
  }

  const copySecret = async () => {
    await navigator.clipboard.writeText(setup.secret)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const errorMessage = error ? errorText(error, translate["settings.security.two-factor.invalid"]()) : null

  return (
    <form
      className="flex flex-col gap-4 rounded-xl border border-neutral-800 bg-neutral-900/50 p-4"
      onSubmit={submit}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <QrCode.Root
          defaultValue={setup.otpauth}
          encoding={{ ecc: "M" }}
          className={`${qrCodeVariant.root({ className: "[--qr-code-size:168px]" })} shrink-0`}
        >
          <QrCode.Frame className={qrCodeVariant.frame()}>
            <QrCode.Pattern className={qrCodeVariant.pattern()} />
          </QrCode.Frame>
          <QrCode.Overlay className={qrCodeVariant.overlay()}>
            <img src="/favicon-96x96.png" alt="" draggable={false} />
          </QrCode.Overlay>
        </QrCode.Root>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <SettingsBadge tone="neutral">
              {translate["settings.security.two-factor.step-1"]()}
            </SettingsBadge>
          </div>
          <Typography className="text-sm font-medium">
            {translate["settings.security.two-factor.setup-title"]()}
          </Typography>
          <Typography color="gray" className="text-sm leading-5">
            {translate["settings.security.two-factor.setup-description"]()}
          </Typography>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-neutral-400">
              {translate["settings.security.two-factor.secret-label"]()}
            </span>
            <div className="flex items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-950/60 py-1.5 pl-3 pr-1.5">
              <code className="min-w-0 flex-1 break-all text-xs text-neutral-300">
                {setup.secret}
              </code>
              <Button
                type="button"
                size="small"
                background="default"
                data-sound="copy"
                aria-label={translate["settings.security.two-factor.copy-secret"]()}
                className="shrink-0"
                onClick={copySecret}
              >
                <Icon name={copied ? "sprite:check" : "sprite:copy"} className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
      <SettingsCodeField
        id="two-factor-code"
        label={translate["settings.security.two-factor.code"]()}
        value={code}
        onChange={setCode}
        placeholder="000000"
        allowBackupCode={false}
        error={errorMessage}
        className="flex min-w-0 flex-col gap-1.5 sm:max-w-xs"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          background="positive"
          disabled={isPending || code.length !== 6}
          withSpinner
          isLoading={isPending}
        >
          {translate["settings.security.two-factor.confirm"]()}
        </Button>
        <Button type="button" background="default" onClick={() => spawn(ctx, (spawnCtx) => twoFactor.reset(spawnCtx))}>
          {translate["settings.security.two-factor.cancel"]()}
        </Button>
      </div>
    </form>
  )
}, "TwoFactorSetupStep")

const BackupStep = reatomComponent(({ ctx }) => {
  const codes = ctx.spy(twoFactorState.backupCodes)
  const [copied, setCopied] = useState(false)

  if (!codes) return null

  const copy = async () => {
    await navigator.clipboard.writeText(codes.join("\n"))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const download = () => {
    downloadTextFile("biomebay-backup-codes.txt", [
      "Biomebay backup codes",
      "",
      translate["settings.security.two-factor.backup-warning"](),
      "",
      ...codes,
    ])
  }

  const finish = () => {
    spawn(ctx, (spawnCtx) => twoFactor.reset(spawnCtx))
    toast.success(translate["settings.security.two-factor.enabled-toast"]())
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-neutral-800 bg-neutral-900/50 p-4">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <SettingsBadge tone="neutral">
            {translate["settings.security.two-factor.step-2"]()}
          </SettingsBadge>
        </div>
        <Typography className="text-sm font-medium">
          {translate["settings.security.two-factor.backup-title"]()}
        </Typography>
      </div>
      <SettingsCallout tone="warning" icon="sprite:lock">
        <Typography color="gray" className="text-sm leading-5">
          {translate["settings.security.two-factor.backup-warning"]()}
        </Typography>
      </SettingsCallout>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {codes.map((code) => (
          <code
            key={code}
            className="rounded-xl border border-neutral-800 bg-neutral-900 px-2 py-2
              text-center text-sm text-neutral-100 select-all"
          >
            {code}
          </code>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" background="default" data-sound="copy" onClick={copy}>
          <Icon name={copied ? "sprite:check" : "sprite:copy"} className="mr-1 size-4" />
          {copied
            ? translate["settings.security.two-factor.copied"]()
            : translate["settings.security.two-factor.copy"]()}
        </Button>
        <Button type="button" background="default" onClick={download}>
          <Icon name="sprite:download" className="mr-1 size-4" />
          {translate["settings.security.two-factor.backup-download"]()}
        </Button>
        <Button type="button" background="positive" onClick={finish}>
          {translate["settings.security.two-factor.done"]()}
        </Button>
      </div>
    </div>
  )
}, "TwoFactorBackupStep")

const DisableForm = reatomComponent(({ ctx }) => {
  const isPending = ctx.spy(twoFactor.disable.statusesAtom).isPending
  const error = ctx.spy(twoFactor.disable.errorAtom)
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")

  const resetError = () => twoFactor.disable.errorAtom.reset(ctx)
  const changePassword = (value: string) => {
    resetError()
    setPassword(value)
  }
  const changeCode = (value: string) => {
    resetError()
    setCode(value)
  }

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!password || code.length < 6) return

    alertDialog.open(ctx, {
      title: translate["settings.security.two-factor.disable-confirm.title"](),
      description: translate["settings.security.two-factor.disable-confirm.description"](),
      confirmLabel: translate["settings.security.two-factor.disable-confirm.confirm"](),
      onConfirm: () => twoFactor.disable(ctx, { password, code }),
    })
  }

  const errorMessage = error ? errorText(error, translate["settings.security.two-factor.wrong-password"]()) : null

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-900/50 p-4">
      <div className="flex flex-col gap-1">
        <Typography className="text-sm font-medium">
          {translate["settings.security.two-factor.disable-title"]()}
        </Typography>
        <Typography color="gray" className="text-sm leading-5">
          {translate["settings.security.two-factor.disable-description"]()}
        </Typography>
      </div>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <SettingsPasswordField
            id="two-factor-password"
            label={translate["settings.security.two-factor.password"]()}
            value={password}
            onChange={changePassword}
          />
          <SettingsCodeField
            id="two-factor-disable-code"
            label={translate["settings.security.two-factor.code-or-backup"]()}
            value={code}
            onChange={changeCode}
            placeholder="000000"
            error={errorMessage}
          />
        </div>
        <Button
          type="submit"
          variant="danger"
          className="self-start"
          disabled={isPending || !password || code.length < 6}
          withSpinner
          isLoading={isPending}
        >
          {translate["settings.security.two-factor.disable"]()}
        </Button>
      </form>
    </div>
  )
}, "TwoFactorDisableForm")

const TwoFactorStatus = reatomComponent(({ ctx }) => {
  const status = ctx.spy(twoFactorState.status)

  if (!status) return null

  if (!status.enabled) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <SettingsBadge tone="neutral">
          {translate["settings.security.two-factor.status-disabled"]()}
        </SettingsBadge>
      </div>
    )
  }

  const remaining = status.backupCodesRemaining
  const low = remaining <= 2

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <SettingsBadge tone="positive">
          {translate["settings.security.two-factor.status-enabled"]()}
        </SettingsBadge>
        <SettingsHint className={low ? "text-gold!" : undefined}>
          {translate["settings.security.two-factor.backup-remaining"]({ count: remaining })}
        </SettingsHint>
      </div>
      {remaining === 0 && (
        <SettingsCallout tone="warning" icon="sprite:lock">
          <Typography color="gray" className="text-sm leading-5">
            {translate["settings.security.two-factor.backup-empty"]()}
          </Typography>
        </SettingsCallout>
      )}
      {remaining > 0 && low && (
        <SettingsHint className="text-gold!">
          {translate["settings.security.two-factor.backup-low"]()}
        </SettingsHint>
      )}
    </div>
  )
}, "TwoFactorStatus")

export const TwoFactorSettings = reatomComponent(({ ctx }) => {
  useUpdate(twoFactor.fetchStatus, [])

  const status = ctx.spy(twoFactorState.status)
  const step = ctx.spy(twoFactorState.step)
  const isSetupPending = ctx.spy(twoFactor.startSetup.statusesAtom).isPending
  const setupError = ctx.spy(twoFactor.startSetup.errorAtom)
  const [password, setPassword] = useState("")

  if (ctx.spy(twoFactor.fetchStatus.errorAtom)) {
    return (
      <Typography color="gray" className="text-sm">
        {translate["settings.security.two-factor.load-error"]()}
      </Typography>
    )
  }

  if (ctx.spy(twoFactor.fetchStatus.statusesAtom).isFirstPending || !status) {
    return <Skeleton className="h-24 w-full" />
  }

  if (step === "setup") return <SetupStep />
  if (step === "backup") return <BackupStep />

  const setupErrorMessage = setupError
    ? errorText(setupError, translate["settings.security.two-factor.wrong-password"]())
    : null

  const changePassword = (value: string) => {
    twoFactor.startSetup.errorAtom.reset(ctx)
    setPassword(value)
  }

  if (status.enabled) {
    return (
      <div className="flex flex-col gap-4">
        <TwoFactorStatus />
        <DisableForm />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <TwoFactorStatus />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,18rem)_max-content] sm:items-end">
        <SettingsPasswordField
          id="two-factor-setup-password"
          label={translate["settings.security.two-factor.password"]()}
          value={password}
          onChange={changePassword}
        />
        <Button
          type="button"
          background="positive"
          className="justify-self-start"
          disabled={isSetupPending || !password}
          withSpinner
          isLoading={isSetupPending}
          onClick={() => spawn(ctx, (spawnCtx) => twoFactor.startSetup(spawnCtx, password))}
        >
          {translate["settings.security.two-factor.enable"]()}
        </Button>
      </div>
      {setupErrorMessage && <SettingsErrorText>{setupErrorMessage}</SettingsErrorText>}
    </div>
  )
}, "TwoFactorSettings")
