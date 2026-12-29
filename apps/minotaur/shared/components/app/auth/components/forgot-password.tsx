import { type ReactNode, useState } from "react";
import { reatomComponent } from "@reatom/npm-react";
import { spawn } from "@reatom/framework";
import { Link } from "@/shared/components/config/link/link";
import { socialsAtom } from "@/shared/models/shared.model";
import { pageState } from "@/shared/models/page-context.model";
import { getNextPath, withAuthNext } from "@/shared/lib/auth-redirect";
import { env } from "@/shared/env";
import { Icon } from "@/shared/ui/icon";
import { Typography } from "@/shared/ui/typography";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { translate } from "@/shared/locales/helpers";
import { forgotRecovery, forgotRecoveryState } from "../models/forgot-password.model";
import { auth, authState } from "../models/auth.model";
import { maybeSpyOptionAtom } from "@/shared/models/app/utils";

const supportEmail = `support@${env.VITE_MAIN_DOMAIN}`;

const ForgotMethod = ({ icon, title, children }: {
  icon: "sprite:device-desktop" | "sprite:question-mark",
  title: string,
  children: ReactNode
}) => (
  <section className="flex flex-col gap-3 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4 sm:p-5">
    <div className="flex items-center gap-3">
      <span className="flex items-center justify-center size-10 rounded-xl bg-neutral-800">
        <Icon name={icon} className="size-5 text-green-400" />
      </span>
      <Typography className="text-base font-semibold">{title}</Typography>
    </div>
    {children}
  </section>
);

const phraseInputClass = `
  w-full min-h-24 rounded-xl bg-neutral-800 px-4 py-2 text-sm sm:text-base
  placeholder:text-neutral-400 outline-none focus-within:ring-2 focus-within:ring-inset focus-within:ring-green-500
`

const RecoveryPhraseMethod = reatomComponent(({ ctx }) => {
  const done = ctx.spy(forgotRecoveryState.done)
  const pending = ctx.spy(forgotRecovery.statusesAtom).isPending || ctx.spy(authState.isProcessing)
  const error = ctx.spy(forgotRecovery.errorAtom)
  const [nickname, setNickname] = useState("")
  const [phrase, setPhrase] = useState("")
  const [password, setPassword] = useState("")
  const [repeat, setRepeat] = useState("")
  const [localError, setLocalError] = useState<string | null>(null)

  if (done) {
    return (
      <ForgotMethod icon="sprite:device-desktop" title={translate["auth.forgot.phrase.title"]()}>
        <Typography className="text-base font-semibold">
          {translate["auth.forgot.phrase.success-title"]()}
        </Typography>
        <Typography className="text-sm text-neutral-300">
          {translate["auth.forgot.phrase.success-description"]()}
        </Typography>
        <Link href="/auth" className="w-fit rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold duration-150 hover:bg-green-500">
          {translate["auth.forgot.phrase.to-login"]()}
        </Link>
      </ForgotMethod>
    );
  }

  const errorText = error ? String(error) : "";
  const message = errorText
    ? errorText.includes("PASSWORD_IS_UNSAFE")
      ? translate["auth.forgot.phrase.password-unsafe"]()
      : errorText.includes("TOO_MANY_REQUESTS")
        ? translate["auth.forgot.phrase.too-many"]()
        : errorText.includes("TOKEN_") || errorText.includes("CAP_UNAVAILABLE")
          ? translate["auth.shared.errors.captcha"]()
          : translate["auth.forgot.phrase.invalid"]()
    : localError;

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);

    if (password.length < 8) {
      setLocalError(translate["auth.forgot.phrase.password-unsafe"]());
      return;
    }

    if (password !== repeat) {
      setLocalError(translate["auth.forgot.phrase.password-mismatch"]());
      return;
    }

    const pofIsActive = maybeSpyOptionAtom(ctx, "flags", "isPof", true);
    const token = ctx.get(authState.token);

    if (pofIsActive && !token) {
      authState.isProcessing(ctx, true);
      auth.defineCap(ctx);
      return;
    }

    if (token) authState.token.reset(ctx);

    spawn(ctx, (spawnCtx) => forgotRecovery(spawnCtx, {
      nickname: nickname.trim(),
      phrase: phrase.trim(),
      newPass: password,
      token: token ?? undefined,
    }));
  };

  return (
    <ForgotMethod icon="sprite:device-desktop" title={translate["auth.forgot.phrase.title"]()}>
      <Typography className="text-sm text-neutral-300">
        {translate["auth.forgot.phrase.description"]()}
      </Typography>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="forgot-nickname" className="text-sm font-medium text-neutral-300">
            {translate["auth.forgot.phrase.nickname"]()}
          </label>
          <Input
            id="forgot-nickname"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            autoComplete="username"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="forgot-phrase" className="text-sm font-medium text-neutral-300">
            {translate["auth.forgot.phrase.words"]()}
          </label>
          <textarea
            id="forgot-phrase"
            className={phraseInputClass}
            value={phrase}
            onChange={(event) => setPhrase(event.target.value)}
            placeholder={translate["auth.forgot.phrase.words-hint"]()}
            spellCheck={false}
            required
          />
          <Typography color="gray" className="text-xs">
            {translate["auth.forgot.phrase.words-hint"]()}
          </Typography>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="forgot-password" className="text-sm font-medium text-neutral-300">
              {translate["auth.forgot.phrase.password"]()}
            </label>
            <Input
              id="forgot-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="forgot-password-repeat" className="text-sm font-medium text-neutral-300">
              {translate["auth.forgot.phrase.password-repeat"]()}
            </label>
            <Input
              id="forgot-password-repeat"
              type="password"
              autoComplete="new-password"
              value={repeat}
              onChange={(event) => setRepeat(event.target.value)}
              required
            />
          </div>
        </div>
        {message && (
          <Typography className="text-sm text-red-300">{message}</Typography>
        )}
        <Button
          type="submit"
          background="positive"
          className="self-start"
          disabled={pending || !nickname.trim() || !phrase.trim() || !password || !repeat}
          withSpinner
          isLoading={pending}
        >
          {translate["auth.forgot.phrase.submit"]()}
        </Button>
      </form>
    </ForgotMethod>
  );
}, "RecoveryPhraseMethod");

export const ForgotPassword = reatomComponent(({ ctx }) => {
  const next = getNextPath(ctx.get(pageState.urlParsed)?.search);
  const backHref = withAuthNext("/auth", next);
  const telegram = ctx.spy(socialsAtom).find((social) => social.value === "tg")?.href;
  const mailto = `mailto:${supportEmail}?subject=${encodeURIComponent(translate["auth.forgot.title"]())}`;

  return (
    <div className="flex flex-col gap-6 w-full max-w-2xl mx-auto px-4 py-6 sm:py-10">
      <div className="flex flex-col gap-2">
        <Link
          href={backHref}
          className="w-fit text-sm text-neutral-400 duration-150 hover:text-neutral-50"
        >
          {translate["auth.forgot.back"]()}
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold">
          {translate["auth.forgot.title"]()}
        </h1>
        <Typography className="text-neutral-400">
          {translate["auth.forgot.description"]()}
        </Typography>
      </div>
      <RecoveryPhraseMethod />
      <ForgotMethod icon="sprite:question-mark" title={translate["auth.forgot.support.title"]()}>
        <Typography className="text-sm text-neutral-300">
          {translate["auth.forgot.support.description"]({ email: supportEmail })}
        </Typography>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={mailto}
            className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold duration-150 hover:bg-green-500"
          >
            {translate["auth.forgot.support.action"]()}
          </a>
          {telegram && (
            <a
              href={telegram}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-neutral-800 px-4 py-2 text-sm font-semibold duration-150 hover:bg-neutral-700"
            >
              {translate["auth.forgot.support.telegram"]()}
            </a>
          )}
        </div>
      </ForgotMethod>
    </div>
  );
}, "ForgotPassword");
