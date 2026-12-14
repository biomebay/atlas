import { useState } from "react";
import { reatomComponent, useUpdate } from "@reatom/npm-react";
import { spawn } from "@reatom/framework";
import { Button } from "@/shared/ui/button";
import { Icon } from "@/shared/ui/icon";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import { Typography } from "@/shared/ui/typography";
import { translate } from "@/shared/locales/helpers";
import { getLocale } from "@/paraglide/runtime";
import { recovery, recoveryState } from "../models/settings-recovery.model";

const errorText = (error: unknown) => {
  const message = String(error ?? "");

  if (message.includes("PASSWORD_OR_LOGIN_INCORRECT")) return translate["settings.security.recovery.error-password"]();
  if (message.includes("TWO_FACTOR")) return translate["settings.security.recovery.error-code"]();
  if (message.includes("TOO_MANY_REQUESTS")) return translate["settings.security.recovery.error-many"]();

  return translate["settings.security.recovery.error-generic"]();
};

const downloadPhrase = (words: string[]) => {
  const header = [
    "Biomebay recovery phrase",
    "",
    translate["settings.security.recovery.file-warning"](),
    "",
    ...words.map((word, index) => `${index + 1}. ${word}`),
  ].join("\n");
  const blob = new Blob([`${header}\n`], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "biomebay-recovery-phrase.txt";
  anchor.click();
  URL.revokeObjectURL(url);
};

const WordsStep = reatomComponent(({ ctx }) => {
  const words = ctx.spy(recoveryState.words);
  const [copied, setCopied] = useState(false);

  if (!words) return null;

  const copy = async () => {
    await navigator.clipboard.writeText(words.join(" "));
    setCopied(true);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Typography className="text-sm font-medium">
          {translate["settings.security.recovery.words-title"]()}
        </Typography>
        <Typography color="gray" className="text-sm">
          {translate["settings.security.recovery.words-description"]()}
        </Typography>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {words.map((word, index) => (
          <code key={`${index}-${word}`} className="rounded-lg bg-neutral-900 px-2 py-1.5 text-center text-xs text-neutral-200">
            <span className="mr-1 text-neutral-500">{index + 1}.</span>
            {word}
          </code>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" background="default" onClick={copy}>
          <Icon name={copied ? "sprite:check" : "sprite:copy"} className="size-4" />
          {copied
            ? translate["settings.security.recovery.copied"]()
            : translate["settings.security.recovery.copy"]()}
        </Button>
        <Button type="button" background="default" onClick={() => downloadPhrase(words)}>
          <Icon name="sprite:download" className="size-4" />
          {translate["settings.security.recovery.download"]()}
        </Button>
        <Button type="button" background="positive" onClick={() => spawn(ctx, (spawnCtx) => recovery.reset(spawnCtx))}>
          {translate["settings.security.recovery.done"]()}
        </Button>
      </div>
    </div>
  );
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

  if (words?.length) return <WordsStep />

  const active = status.active
  const used = Boolean(status.usedAt) && !active
  const created = status.createdAt
    ? new Intl.DateTimeFormat(getLocale(), { dateStyle: "medium" }).format(new Date(status.createdAt))
    : null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Typography className="text-sm font-medium">
          {active
            ? translate["settings.security.recovery.active"]({ date: created ?? "" })
            : used
              ? translate["settings.security.recovery.used"]()
              : translate["settings.security.recovery.none"]()}
        </Typography>
        <Typography color="gray" className="text-sm">
          {translate["settings.security.recovery.description"]()}
        </Typography>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="recovery-password" className="text-sm font-medium text-neutral-300">
            {translate["settings.security.recovery.password"]()}
          </label>
          <Input
            id="recovery-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {twoFactorEnabled && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="recovery-code" className="text-sm font-medium text-neutral-300">
              {translate["settings.security.recovery.code"]()}
            </label>
            <Input
              id="recovery-code"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/[^A-Za-z0-9-]/g, "").toUpperCase().slice(0, 20))}
              autoComplete="one-time-code"
              placeholder="000000"
              maxLength={20}
            />
          </div>
        )}
        <Button
          type="button"
          background="positive"
          className="self-start"
          disabled={isPending || !password || (twoFactorEnabled && code.length < 6)}
          withSpinner
          isLoading={isPending}
          onClick={() => spawn(ctx, (spawnCtx) => recovery.create(spawnCtx, {
            password,
            ...(twoFactorEnabled ? { code } : {}),
          }))}
        >
          {active
            ? translate["settings.security.recovery.rotate"]()
            : translate["settings.security.recovery.create"]()}
        </Button>
      </div>
      {error && (
        <Typography className="text-sm text-red-300">
          {errorText(error)}
        </Typography>
      )}
    </div>
  )
}, "RecoverySettings")
