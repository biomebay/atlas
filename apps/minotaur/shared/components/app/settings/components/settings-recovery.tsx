import { useState } from "react"
import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { spawn } from "@reatom/framework"
import { Checkbox } from "@ark-ui/react/checkbox"
import { toast } from "sonner"
import { Button } from "@/shared/ui/button"
import { Icon } from "@/shared/ui/icon"
import { Input } from "@/shared/ui/input"
import { Skeleton } from "@/shared/ui/skeleton"
import { Typography } from "@/shared/ui/typography"
import { CheckboxIndicatorIcon, checkboxVariant } from "@/shared/ui/checkbox"
import { Link } from "@/shared/components/config/link/link"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"
import { translate } from "@/shared/locales/helpers"
import { getLocale } from "@/paraglide/runtime"
import {
  SettingsBadge, SettingsCallout, SettingsHint,
} from "./ui"
import {
  SettingsCodeField, SettingsErrorText, SettingsPasswordField, downloadTextFile,
} from "./settings-fields"
import { recovery, recoveryState } from "../models/settings-recovery.model"

const errorText = (error: unknown) => {
  const message = String(error ?? "")

  if (message.includes("PASSWORD_OR_LOGIN_INCORRECT")) return translate["settings.security.recovery.error-password"]()
  if (message.includes("TWO_FACTOR")) return translate["settings.security.recovery.error-code"]()
  if (message.includes("TOO_MANY_REQUESTS")) return translate["settings.security.recovery.error-many"]()

  return translate["settings.security.recovery.error-generic"]()
}

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(getLocale(), { dateStyle: "medium" }).format(new Date(iso))

const CONFIRM_WORDS_COUNT = 3

const pickConfirmationPositions = (total: number) => {
  const indices = Array.from({ length: total }, (_, index) => index)

  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = indices[i]
    indices[i] = indices[j]
    indices[j] = current
  }

  return indices.slice(0, Math.min(CONFIRM_WORDS_COUNT, total))
}

const WordsStep = reatomComponent<{ onDone: () => void }>(({ ctx, onDone }) => {
  const words = ctx.spy(recoveryState.words)
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)
  const [step, setStep] = useState<"words" | "confirm">("words")
  const [positions, setPositions] = useState<number[]>([])
  const [answers, setAnswers] = useState<string[]>([])
  const [confirmError, setConfirmError] = useState<string | null>(null)

  if (!words) return null

  const copy = async () => {
    await navigator.clipboard.writeText(words.join(" "))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const download = () => {
    downloadTextFile("biomebay-recovery-phrase.txt", [
      "Biomebay recovery phrase",
      "",
      translate["settings.security.recovery.file-warning"](),
      "",
      ...words.map((word, index) => `${index + 1}. ${word}`),
    ])
  }

  const startConfirmation = () => {
    const picked = pickConfirmationPositions(words.length)
    setPositions(picked)
    setAnswers(picked.map(() => ""))
    setConfirmError(null)
    setStep("confirm")
  }

  const backToWords = () => {
    setConfirmError(null)
    setStep("words")
  }

  const changeAnswer = (index: number, value: string) => {
    setConfirmError(null)
    setAnswers((current) => current.map((answer, answerIndex) => (
      answerIndex === index ? value : answer
    )))
  }

  const submitConfirmation = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const matches = positions.every((position, index) => (
      (answers[index] ?? "").trim().toLowerCase() === words[position]?.toLowerCase()
    ))

    if (!matches) {
      setConfirmError(translate["settings.security.recovery.confirm.mismatch"]())
      return
    }

    onDone()
  }

  if (step === "confirm") {
    return (
      <form className="flex flex-col gap-4" onSubmit={submitConfirmation}>
        <div className="flex flex-col gap-1">
          <Typography className="text-sm font-medium">
            {translate["settings.security.recovery.confirm.title"]()}
          </Typography>
          <Typography color="gray" className="text-sm leading-5">
            {translate["settings.security.recovery.confirm.description"]()}
          </Typography>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {positions.map((position, index) => (
            <div key={position} className="flex min-w-0 flex-col gap-1.5">
              <label
                htmlFor={`recovery-confirm-${position}`}
                className="text-sm font-medium text-neutral-300"
              >
                {translate["settings.security.recovery.confirm.label"]({ position: position + 1 })}
              </label>
              <Input
                id={`recovery-confirm-${position}`}
                value={answers[index] ?? ""}
                onChange={(event) => changeAnswer(index, event.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                variant={confirmError ? "danger" : "default"}
                aria-invalid={Boolean(confirmError)}
                aria-describedby={confirmError ? "recovery-confirm-error" : undefined}
              />
            </div>
          ))}
        </div>
        {confirmError && (
          <span id="recovery-confirm-error" role="alert" className="text-sm text-red">
            {confirmError}
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            background="positive"
            disabled={answers.some((answer) => !answer.trim())}
          >
            {translate["settings.security.recovery.confirm.submit"]()}
          </Button>
          <Button type="button" background="default" onClick={backToWords}>
            {translate["settings.security.recovery.confirm.back"]()}
          </Button>
        </div>
      </form>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <SettingsCallout
        tone="warning"
        icon="sprite:lock"
        title={translate["settings.security.recovery.words-title"]()}
      >
        <Typography color="gray" className="text-sm leading-5">
          {translate["settings.security.recovery.words-warning"]()}
        </Typography>
      </SettingsCallout>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {words.map((word, index) => (
          <code
            key={`${index}-${word}`}
            className="flex items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-900
              px-3 py-2 text-sm text-neutral-100"
          >
            <span className="w-5 shrink-0 text-right text-xs text-neutral-500">{index + 1}.</span>
            <span className="select-all font-medium">{word}</span>
          </code>
        ))}
      </div>
      <Checkbox.Root
        id="recovery-phrase-saved"
        checked={saved}
        onCheckedChange={({ checked }) => {
          if (typeof checked === "boolean") setSaved(checked)
        }}
        className="flex cursor-pointer items-start gap-2"
      >
        <Checkbox.Control className={`${checkboxVariant.control({ variant: "filled" })} mt-0.5`}>
          <Checkbox.Indicator className={checkboxVariant.indicator()}>
            <CheckboxIndicatorIcon />
          </Checkbox.Indicator>
        </Checkbox.Control>
        <Checkbox.Label className="select-none text-sm leading-5 text-neutral-300">
          {translate["settings.security.recovery.saved-check"]()}
        </Checkbox.Label>
        <Checkbox.HiddenInput />
      </Checkbox.Root>
      <div className="flex flex-wrap gap-2">
        <Button type="button" background="default" data-sound="copy" onClick={copy}>
          <Icon name={copied ? "sprite:check" : "sprite:copy"} className="mr-1 size-4" />
          {copied
            ? translate["settings.security.recovery.copied"]()
            : translate["settings.security.recovery.copy"]()}
        </Button>
        <Button type="button" background="default" onClick={download}>
          <Icon name="sprite:download" className="mr-1 size-4" />
          {translate["settings.security.recovery.download"]()}
        </Button>
        <Button type="button" background="positive" disabled={!saved} onClick={startConfirmation}>
          {translate["settings.security.recovery.confirm.continue"]()}
        </Button>
      </div>
    </div>
  )
}, "RecoveryWordsStep")

export const RecoverySettings = reatomComponent(({ ctx }) => {
  useUpdate(recovery.fetchStatus, [])

  const status = ctx.spy(recoveryState.status)
  const words = ctx.spy(recoveryState.words)
  const twoFactorEnabled = ctx.spy(recoveryState.twoFactorEnabled)
  const isPending = ctx.spy(recovery.create.statusesAtom).isPending
  const error = ctx.spy(recovery.create.errorAtom)
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")

  if (ctx.spy(recovery.fetchStatus.errorAtom)) {
    return (
      <Typography color="gray" className="text-sm">
        {translate["settings.security.recovery.load-error"]()}
      </Typography>
    )
  }

  if (ctx.spy(recovery.fetchStatus.statusesAtom).isFirstPending || !status) {
    return <Skeleton className="h-24 w-full" />
  }

  if (words?.length) {
    return (
      <WordsStep onDone={() => {
        setPassword("")
        setCode("")
        spawn(ctx, (spawnCtx) => recovery.reset(spawnCtx))
        toast.success(translate["settings.security.recovery.saved-toast"]())
      }} />
    )
  }

  const active = status.active
  const used = Boolean(status.usedAt) && !active
  let badgeTone: "positive" | "warning" | "neutral" = "neutral"
  let badgeText = translate["settings.security.recovery.status-none"]()
  let dateText: string | null = null

  if (active) {
    badgeTone = "positive"
    badgeText = translate["settings.security.recovery.status-active"]()
    if (status.createdAt) {
      dateText = translate["settings.security.recovery.created-at"]({ date: formatDate(status.createdAt) })
    }
  } else if (used) {
    badgeTone = "warning"
    badgeText = translate["settings.security.recovery.status-used"]()
    if (status.usedAt) {
      dateText = translate["settings.security.recovery.used-at"]({ date: formatDate(status.usedAt) })
    }
  }

  const errorMessage = error ? errorText(error) : null

  const resetCreateError = () => recovery.create.errorAtom.reset(ctx)
  const changePassword = (value: string) => {
    resetCreateError()
    setPassword(value)
  }
  const changeCode = (value: string) => {
    resetCreateError()
    setCode(value)
  }
  const submit = () => {
    const payload = { password, ...(twoFactorEnabled ? { code } : {}) }

    if (!active) {
      spawn(ctx, (spawnCtx) => recovery.create(spawnCtx, payload))
      return
    }

    alertDialog.open(ctx, {
      title: translate["settings.security.recovery.rotate-confirm.title"](),
      description: translate["settings.security.recovery.rotate-confirm.description"](),
      confirmLabel: translate["settings.security.recovery.rotate-confirm.confirm"](),
      onConfirm: () => recovery.create(ctx, payload),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <SettingsBadge tone={badgeTone}>{badgeText}</SettingsBadge>
        {dateText && <SettingsHint>{dateText}</SettingsHint>}
      </div>
      <div
        className={twoFactorEnabled
          ? "grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_max-content] sm:items-end"
          : "grid gap-3 sm:grid-cols-[minmax(0,18rem)_max-content] sm:items-end"}
      >
        <SettingsPasswordField
          id="recovery-password"
          label={translate["settings.security.recovery.password"]()}
          value={password}
          onChange={changePassword}
        />
        {twoFactorEnabled && (
          <SettingsCodeField
            id="recovery-code"
            label={translate["settings.security.recovery.code-or-backup"]()}
            value={code}
            onChange={changeCode}
            placeholder="000000"
          />
        )}
        <Button
          type="button"
          background={active ? "default" : "positive"}
          className="justify-self-start"
          disabled={isPending || !password || (twoFactorEnabled && code.length < 6)}
          withSpinner
          isLoading={isPending}
          onClick={submit}
        >
          {active
            ? translate["settings.security.recovery.rotate"]()
            : translate["settings.security.recovery.create"]()}
        </Button>
      </div>
      {errorMessage && <SettingsErrorText>{errorMessage}</SettingsErrorText>}
      <SettingsHint>
        {translate["settings.security.recovery.forgot-hint"]()}{" "}
        <Link href="/auth/forgot" className="inline text-green-400 hover:text-green-300">
          {translate["settings.security.recovery.forgot-link"]()}
        </Link>
      </SettingsHint>
    </div>
  )
}, "RecoverySettings")
