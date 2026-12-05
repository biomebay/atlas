import { reatomComponent } from "@reatom/npm-react"
import { Button } from "@/shared/ui/button"
import { CardWithBorder } from "@/shared/ui/card-with-border"
import { Icon, type IconName } from "@/shared/ui/icon"
import { Input } from "@/shared/ui/input"
import { Typography } from "@/shared/ui/typography"
import { Link } from "@/shared/components/config/link/link"
import { TEAM_CONTACTS, TEAM_ROLES, type TeamContactType, type TeamRole } from "@/shared/schemas/team"
import { translate } from "@/shared/locales/helpers"
import { clearJoinError, joinState, submitJoin, toggleJoinRole } from "../models/join.model"

const ROLE_TITLE: Record<TeamRole, string> = {
  builder: "team.join.role-builder",
  developer: "team.join.role-developer",
  designer: "team.join.role-designer",
  moderator: "team.join.role-moderator",
  content: "team.join.role-content",
  other: "team.join.role-other",
}

const ROLE_DESCRIPTION: Record<TeamRole, string> = {
  builder: "team.join.role-builder-desc",
  developer: "team.join.role-developer-desc",
  designer: "team.join.role-designer-desc",
  moderator: "team.join.role-moderator-desc",
  content: "team.join.role-content-desc",
  other: "team.join.role-other-desc",
}

const ROLE_ICON: Record<TeamRole, IconName> = {
  builder: "sprite:mountain",
  developer: "sprite:settings",
  designer: "sprite:color-picker",
  moderator: "sprite:shield-half",
  content: "sprite:book",
  other: "sprite:stars",
}

const JOIN_ERROR_MESSAGES: Record<string, () => string> = {
  ROLES_REQUIRED: () => translate["team.join.errors.roles-required"](),
  ABOUT_TOO_SHORT: () => translate["team.join.errors.about-too-short"](),
  ABOUT_TOO_LONG: () => translate["team.join.errors.about-too-long"](),
  TELEGRAM_REQUIRED: () => translate["team.join.errors.telegram-required"](),
  TELEGRAM_TOO_LONG: () => translate["team.join.errors.telegram-too-long"](),
  EMAIL_INVALID: () => translate["team.join.errors.email-invalid"](),
  EMAIL_TOO_LONG: () => translate["team.join.errors.email-too-long"](),
  PORTFOLIO_TOO_LONG: () => translate["team.join.errors.portfolio-too-long"](),
  CAP_FAILED: () => translate["team.join.errors.cap-failed"](),
  RATE_LIMITED: () => translate["team.join.errors.rate-limited"](),
}

const getJoinError = (error: string) =>
  JOIN_ERROR_MESSAGES[error]?.() ?? translate["team.join.errors.generic"]()

const fieldClass = "w-full min-h-32 rounded-xl border border-transparent bg-neutral-800 p-3 text-sm text-neutral-50 outline-none duration-150 focus:ring-2 focus:ring-inset focus:ring-green-500"

const invalidFieldClass = "border-red ring-1 ring-red/30"

const FormSection = ({ title, hint, children }: {
  title: string
  hint?: string
  children: React.ReactNode
}) => (
  <section className="flex flex-col gap-3 border-t border-neutral-800 pt-6 first:border-t-0 first:pt-0">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <Typography className="text-sm font-semibold text-neutral-100">{title}</Typography>
      {hint && <Typography className="text-xs text-neutral-500">{hint}</Typography>}
    </div>
    {children}
  </section>
)

const RolesPicker = reatomComponent(({ ctx }) => {
  const roles = ctx.spy(joinState.roles)

  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {TEAM_ROLES.map((role) => {
        const active = roles.includes(role)

        return (
          <button
            key={role}
            type="button"
            aria-pressed={active}
            onClick={() => toggleJoinRole(ctx, role)}
            className={`relative flex flex-col items-start gap-2 rounded-xl p-3 text-left duration-150
              ${active
                ? "bg-green-500/10 ring-1 ring-inset ring-green-500/40"
                : "bg-neutral-800/60 hover:bg-neutral-800"
              }`}
          >
            <span className={`flex size-9 items-center justify-center rounded-lg
              ${active ? "bg-green-500/15 text-green-300" : "bg-neutral-800 text-neutral-400"}`}>
              <Icon name={ROLE_ICON[role]} className="size-4" />
            </span>
            <span className="flex flex-col gap-0.5">
              <Typography className="text-sm font-semibold text-neutral-100">
                {/* @ts-expect-error paraglide keys are generated from messages */}
                {translate[ROLE_TITLE[role]]()}
              </Typography>
              <Typography className="text-xs leading-snug text-neutral-500">
                {/* @ts-expect-error paraglide keys are generated from messages */}
                {translate[ROLE_DESCRIPTION[role]]()}
              </Typography>
            </span>
            {active && (
              <span className="absolute right-2.5 top-2.5 flex size-4 items-center justify-center rounded-full bg-green-500 text-neutral-950">
                <Icon name="sprite:check" className="size-3" />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}, "JoinRolesPicker")

const ContactPicker = reatomComponent(({ ctx }) => {
  const type = ctx.spy(joinState.contactType)
  const value = ctx.spy(joinState.contact)
  const error = ctx.spy(joinState.error)
  const invalid = error === "TELEGRAM_REQUIRED" || error === "TELEGRAM_TOO_LONG"
    || error === "EMAIL_INVALID" || error === "EMAIL_TOO_LONG"

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {TEAM_CONTACTS.map((option) => (
          <Button
            key={option}
            type="button"
            background={type === option ? "white" : "default"}
            aria-pressed={type === option}
            className="h-9 px-3 text-sm"
            onClick={() => {
              joinState.contactType(ctx, option as TeamContactType)
              joinState.contact(ctx, "")
              clearJoinError(ctx)
            }}
          >
            {option === "telegram"
              ? translate["team.join.contact-telegram"]()
              : translate["team.join.contact-email"]()
            }
          </Button>
        ))}
      </div>
      <Input
        id="join-contact"
        type={type === "email" ? "email" : "text"}
        value={value}
        variant={invalid ? "danger" : "default"}
        aria-invalid={invalid}
        placeholder={type === "telegram"
          ? translate["team.join.contact-telegram-placeholder"]()
          : translate["team.join.contact-email-placeholder"]()}
        maxLength={type === "email" ? 128 : 64}
        onClick={() => clearJoinError(ctx)}
        onChange={(event) => {
          clearJoinError(ctx)
          joinState.contact(ctx, event.target.value)
        }}
      />
    </div>
  )
}, "JoinContactPicker")

const JoinError = reatomComponent(({ ctx }) => {
  const error = ctx.spy(joinState.error)
  if (!error) return null

  return (
    <div role="alert" aria-live="assertive" className="rounded-xl bg-red/10 px-3 py-2 text-sm font-semibold text-red">
      {getJoinError(error)}
    </div>
  )
}, "JoinError")

const JoinSuccess = () => (
  <CardWithBorder contentClassName="flex flex-col gap-4 p-6">
    <span className="flex size-10 items-center justify-center rounded-full bg-green-500/15">
      <Icon name="sprite:check" className="size-5 text-green-300" />
    </span>
    <div className="flex flex-col gap-1">
      <Typography variant="title">{translate["team.join.success-title"]()}</Typography>
      <Typography className="text-neutral-400">
        {translate["team.join.success-text"]()}
      </Typography>
    </div>
    <Link
      href="/"
      className="w-fit rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold duration-150 hover:bg-green-500"
    >
      {translate["team.join.back-home"]()}
    </Link>
  </CardWithBorder>
)

export const JoinForm = reatomComponent(({ ctx }) => {
  if (ctx.spy(joinState.submitted)) return <JoinSuccess />

  const about = ctx.spy(joinState.about)
  const portfolio = ctx.spy(joinState.portfolio)
  const error = ctx.spy(joinState.error)
  const isProcessing = ctx.spy(joinState.isProcessing)

  return (
    <CardWithBorder contentClassName="flex flex-col gap-6 p-4 sm:p-6">
      <FormSection title={translate["team.join.roles"]()}>
        <RolesPicker />
      </FormSection>
      <FormSection title={translate["team.join.about"]()} hint={translate["team.join.about-hint"]()}>
        <textarea
          id="join-about"
          className={`${fieldClass} ${error?.startsWith("ABOUT_") ? invalidFieldClass : ""}`}
          value={about}
          aria-invalid={error?.startsWith("ABOUT_")}
          placeholder={translate["team.join.about-placeholder"]()}
          maxLength={2000}
          onClick={() => clearJoinError(ctx)}
          onInput={(event) => {
            clearJoinError(ctx)
            joinState.about(ctx, event.currentTarget.value)
          }}
        />
        <span className="self-end text-[11px] tabular-nums text-neutral-500">{about.length}/2000</span>
      </FormSection>
      <FormSection title={translate["team.join.contact"]()}>
        <ContactPicker />
      </FormSection>
      <FormSection title={translate["team.join.portfolio"]()}>
        <textarea
          id="join-portfolio"
          className={`${fieldClass} ${error === "PORTFOLIO_TOO_LONG" ? invalidFieldClass : ""}`}
          value={portfolio}
          aria-invalid={error === "PORTFOLIO_TOO_LONG"}
          placeholder={translate["team.join.portfolio-placeholder"]()}
          maxLength={2000}
          onClick={() => clearJoinError(ctx)}
          onInput={(event) => {
            clearJoinError(ctx)
            joinState.portfolio(ctx, event.currentTarget.value)
          }}
        />
        <span className="self-end text-[11px] tabular-nums text-neutral-500">{portfolio.length}/2000</span>
      </FormSection>
      <JoinError />
      <div className="flex flex-col gap-2">
        <Button
          background="positive"
          className="h-11 w-full px-5 font-semibold sm:w-fit"
          disabled={isProcessing}
          withSpinner
          isLoading={isProcessing}
          onClick={() => submitJoin(ctx)}
        >
          {isProcessing ? translate["team.join.sending"]() : translate["team.join.submit"]()}
        </Button>
        <Typography className="text-xs text-neutral-500">{translate["team.join.cap-note"]()}</Typography>
      </div>
    </CardWithBorder>
  )
}, "JoinForm")
