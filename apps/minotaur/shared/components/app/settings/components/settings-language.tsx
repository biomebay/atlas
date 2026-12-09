import { reatomComponent } from "@reatom/npm-react"
import type { ReactNode } from "react"
import { spawn, type Ctx } from "@reatom/framework"
import { clsx } from "cnfast"
import { toast } from "sonner"
import { locales, type Locale } from "@/paraglide/runtime"
import { LOCALES_MAP, LOCALES_NATIVE_MAP } from "@/shared/locales"
import { detectBrowserLocale } from "@/shared/lib/locale"
import { locale, localeState } from "@/shared/models/shared.model"
import { translate } from "@/shared/locales/helpers"
import { Icon, type IconName } from "@/shared/ui/icon"
import { Typography } from "@/shared/ui/typography"
import { CardWithBorder } from "@/shared/ui/card-with-border"
import { SettingsContentWrapper } from "./ui"
import { settingsState } from "../models/settings.model"
import { languagePreview } from "../models/settings-language.model"

const LOCALE_FLAGS: Record<Locale, IconName> = {
  en: "sprite:flag-en",
  ru: "sprite:flag-ru",
}

const PREVIEW_DATE = new Date(2026, 10, 17, 14, 30)

/** The locale switch remounts the layout; reopen the dialog on the same page. */
const reopenLanguageSettings = (ctx: Ctx) => {
  ctx.schedule(() => {
    window.setTimeout(() => {
      settingsState.target(ctx, { parent: "app", child: "language" })
      settingsState.isOpen(ctx, true)
    }, 60)
  })
}

const optionClass = (active: boolean) => clsx(
  "flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 text-left duration-150",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-400",
  active
    ? "border-green-500/50 bg-neutral-800"
    : "border-neutral-800 bg-neutral-900 hover:border-neutral-700 hover:bg-neutral-800",
)

const OptionIcon = ({ children }: { children: ReactNode }) => (
  <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden
    rounded-full bg-neutral-800 ring-1 ring-neutral-700/60">
    {children}
  </span>
)

const OptionCheck = ({ active }: { active: boolean }) => (
  <span className={clsx(
    "flex size-5 shrink-0 items-center justify-center rounded-full",
    active ? "bg-green-500/15 text-green-400" : "text-transparent",
  )}>
    <Icon name="sprite:check" className="size-3.5" />
  </span>
)

const AutoOption = reatomComponent(({ ctx }) => {
  const isAuto = ctx.spy(localeState.isAuto)
  const autoLocale = detectBrowserLocale()
  const autoLanguage = LOCALES_NATIVE_MAP[autoLocale]

  const handle = () => {
    languagePreview.set(ctx, null)

    spawn(ctx, async (spawnCtx) => {
      await locale.auto(spawnCtx)
      toast.success(translate["settings.language.applied"]({ language: autoLanguage }))
      reopenLanguageSettings(spawnCtx)
    })
  }

  const previewAuto = () => languagePreview.set(ctx, autoLocale)

  return (
    <button
      type="button"
      onClick={handle}
      aria-pressed={isAuto}
      onMouseEnter={previewAuto}
      onFocus={previewAuto}
      onBlur={() => languagePreview.set(ctx, null)}
      className={optionClass(isAuto)}
    >
      <OptionIcon>
        <Icon name="sprite:language" className="size-5 text-neutral-300" />
      </OptionIcon>
      <span className="flex min-w-0 flex-1 flex-col items-start">
        <span className="truncate text-sm font-semibold">
          {translate["settings.language.auto.title"]()}
        </span>
        <span className="truncate text-xs text-neutral-400">
          {translate["settings.language.auto.description"]()}
        </span>
      </span>
      <span className="flex max-w-28 shrink-0 items-center rounded-md bg-neutral-800 px-2 py-1
        text-[11px] text-neutral-300">
        <span className="truncate">
          {translate["settings.language.auto.browser"]({ language: autoLanguage })}
        </span>
      </span>
      <OptionCheck active={isAuto} />
    </button>
  )
}, "AutoOption")

const LocaleOption = reatomComponent<{ value: Locale }>(({ ctx, value }) => {
  const current = ctx.spy(localeState.current)
  const isAuto = ctx.spy(localeState.isAuto)
  const active = !isAuto && current === value
  const secondary = LOCALES_NATIVE_MAP[value] === LOCALES_MAP[value] ? null : LOCALES_MAP[value]

  const handle = () => {
    languagePreview.set(ctx, null)

    locale.change(ctx, value, () => {
      toast.success(translate["settings.language.applied"]({
        language: LOCALES_NATIVE_MAP[value],
      }))
      reopenLanguageSettings(ctx)
    })
  }

  const previewLocale = () => languagePreview.set(ctx, value)

  return (
    <button
      type="button"
      onClick={handle}
      aria-pressed={active}
      onMouseEnter={previewLocale}
      onFocus={previewLocale}
      onBlur={() => languagePreview.set(ctx, null)}
      className={optionClass(active)}
    >
      <OptionIcon>
        <Icon name={LOCALE_FLAGS[value]} className="size-6" />
      </OptionIcon>
      <span className="flex min-w-0 flex-1 flex-col items-start">
        <span className="truncate text-sm font-semibold" lang={value}>
          {LOCALES_NATIVE_MAP[value]}
        </span>
        {secondary && (
          <span className="truncate text-xs text-neutral-400" lang={value}>
            {secondary}
          </span>
        )}
      </span>
      <OptionCheck active={active} />
    </button>
  )
}, "LocaleOption")

const LanguagePreview = reatomComponent(({ ctx }) => {
  const current = ctx.spy(localeState.current)
  const previewLocale = ctx.spy(languagePreview.locale) ?? current
  const date = new Intl.DateTimeFormat(previewLocale, {
    dateStyle: "long",
    timeStyle: "short",
  }).format(PREVIEW_DATE)
  const number = new Intl.NumberFormat(previewLocale).format(1234567.89)

  return (
    <CardWithBorder contentClassName="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <Typography className="text-sm font-semibold">
            {translate["settings.language.preview.title"]()}
          </Typography>
          <span className="text-[11px] text-neutral-500">
            {translate["settings.language.preview.note"]()}
          </span>
        </div>
        <span className="flex items-center gap-1.5 rounded-md bg-neutral-800 px-2 py-1
          text-[11px] text-neutral-300">
          <Icon name={LOCALE_FLAGS[previewLocale]} className="size-3.5" />
          <span lang={previewLocale}>{LOCALES_NATIVE_MAP[previewLocale]}</span>
        </span>
      </div>
      <div lang={previewLocale} aria-live="polite" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1
          rounded-lg bg-neutral-800/60 px-3 py-2">
          <span className="text-xs text-neutral-400">
            {translate["settings.language.preview.date"]()}
          </span>
          <span className="text-sm font-medium text-neutral-100">{date}</span>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1
          rounded-lg bg-neutral-800/60 px-3 py-2">
          <span className="text-xs text-neutral-400">
            {translate["settings.language.preview.number"]()}
          </span>
          <span className="text-sm font-medium text-neutral-100">{number}</span>
        </div>
      </div>
    </CardWithBorder>
  )
}, "LanguagePreview")

const LanguageDivider = () => (
  <div className="flex items-center gap-3 py-1">
    <span className="h-px flex-1 bg-neutral-800" />
    <span className="shrink-0 text-[11px] uppercase tracking-wide text-neutral-500">
      {translate["settings.language.manual"]()}
    </span>
    <span className="h-px flex-1 bg-neutral-800" />
  </div>
)

const LanguageFootnote = () => (
  <Typography className="flex items-start gap-2 text-xs leading-4 text-neutral-500">
    <Icon name="sprite:book" className="mt-0.5 size-4 shrink-0" />
    {translate["settings.language.footnote"]()}
  </Typography>
)

const SettingsLanguageContent = reatomComponent(({ ctx }) => {
  return (
    <SettingsContentWrapper
      title={translate["settings.language.heading"]()}
      description={translate["settings.language.description"]()}
    >
      <div
        className="flex w-full flex-col gap-4"
        onMouseLeave={() => languagePreview.set(ctx, null)}
      >
        <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
          <legend className="sr-only">
            {translate["settings.language.heading"]()}
          </legend>
          <AutoOption />
          <LanguageDivider />
          {locales.map((value) => <LocaleOption key={value} value={value} />)}
        </fieldset>
        <LanguagePreview />
        <LanguageFootnote />
      </div>
    </SettingsContentWrapper>
  )
}, "SettingsLanguageContent")

export const SettingsLanguage = () => <SettingsLanguageContent />
