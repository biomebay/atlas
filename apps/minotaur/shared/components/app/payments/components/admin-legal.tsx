import { reatomComponent, useUpdate } from "@reatom/npm-react"
import type { ReactNode } from "react"
import { Checkbox } from "@ark-ui/react/checkbox"
import { Avatar } from "@/shared/ui/avatar"
import { Button } from "@/shared/ui/button"
import { CheckboxIndicatorIcon, checkboxVariant } from "@/shared/ui/checkbox"
import { ErrorBlock } from "@/shared/ui/error-block"
import { Input } from "@/shared/ui/input"
import { Noop } from "@/shared/ui/noop"
import { Switch } from "@/shared/ui/switch"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/shared/ui/table"
import { Typography } from "@/shared/ui/typography"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import { SectionWrapper } from "../../private/components/ui"
import { FakePaymentSection, OrdersSection } from "../../private/components/economy"
import { economy } from "../../private/models/economy.model"
import {
  AGE_BANDS, adminConsentValidAtom, adminLegal, adminLegalErrorMessage,
  adminLegalState, adminLimitsValidAtom, adminOfferValidAtom,
  type AdminConsent, type AdminLegalTab, type AdminOffer, type AdminProvider, type AgeBand,
} from "../models/admin-legal.model"
import { formatRub } from "../models/labels"

const formatDate = (value: string | null | undefined) => {
  if (!value) return "—"

  const date = dayjs(value)
  return date.isValid() ? date.format("DD.MM.YYYY HH:mm") : value
}

const ageBandLabel = (value: string | null | undefined) => {
  switch (value) {
    case "<18":
      return translate["payments.topup.age.under18"]()
    case "18+":
      return translate["payments.topup.age.adult"]()
    default:
      return translate["payments.admin.player.age-not-set"]()
  }
}

const TEXTAREA_CLASS = `min-h-20 w-full resize-y rounded-xl border border-neutral-800 bg-neutral-900
  px-3 py-2 text-sm text-neutral-100 outline-none focus:border-neutral-600`

const Badge = ({ positive, children }: { positive: boolean, children: ReactNode }) => (
  <span className={positive
    ? "rounded-md border border-green-500/20 bg-green-500/10 px-2 py-0.5 text-xs text-green-400"
    : "rounded-md border border-neutral-700 bg-neutral-800 px-2 py-0.5 text-xs text-neutral-400"}
  >
    {children}
  </span>
)

const Field = ({ label, hint, children }: {
  label: string
  hint?: string
  children: ReactNode
}) => (
  <label className="flex flex-col gap-1">
    <span className="text-xs text-neutral-400">{label}</span>
    {children}
    {hint && <span className="text-[11px] text-neutral-500">{hint}</span>}
  </label>
)

const StatCell = ({ label, value }: { label: string, value: string }) => (
  <div className="flex flex-col gap-0.5 rounded-lg border border-neutral-800 bg-neutral-800/40 px-3 py-2">
    <span className="text-[10px] font-medium uppercase tracking-wide text-neutral-500">
      {label}
    </span>
    <span className="truncate text-sm font-semibold text-neutral-50">{value}</span>
  </div>
)

const PlayerSearch = reatomComponent(({ ctx }) => {
  const target = ctx.spy(adminLegalState.target)
  const suggestions = ctx.spy(adminLegalState.suggestions)
  const pending = ctx.spy(adminLegal.search.statusesAtom).isPending
  const error = ctx.spy(adminLegal.search.errorAtom)

  const choose = (nickname: string) => {
    adminLegalState.target(ctx, nickname)
    adminLegalState.suggestions(ctx, [])
    adminLegal.search(ctx, nickname)
  }

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <Typography className="text-sm font-semibold">
        {translate["payments.admin.player.search-title"]()}
      </Typography>
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
        onSubmit={(event) => {
          event.preventDefault()
          adminLegalState.suggestions(ctx, [])
          adminLegal.search(ctx)
        }}
      >
        <div className="relative flex-1">
          <Input
            value={target}
            onChange={(event) => {
              const value = event.target.value
              adminLegalState.target(ctx, value)

              if (value.trim().length >= 2) adminLegal.suggest(ctx, value)
              else adminLegalState.suggestions(ctx, [])
            }}
            placeholder={translate["payments.admin.player.nickname"]()}
            maxLength={32}
            className="h-9 w-full"
          />
          {suggestions.length > 0 && (
            <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl
              border border-neutral-800 bg-neutral-900 shadow-xl">
              {suggestions.map((hit) => (
                <button
                  key={hit.uuid}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(hit.nickname)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm
                    text-neutral-200 duration-150 hover:bg-neutral-800"
                >
                  <Avatar nickname={hit.nickname} url={hit.avatar ?? ""} className="size-6" />
                  <span className="truncate">{hit.nickname}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <Button
          background="white"
          className="h-9 px-4 text-xs font-semibold"
          disabled={pending || target.trim().length === 0}
        >
          {translate["payments.admin.player.search"]()}
        </Button>
      </form>
      {error && <ErrorBlock title={adminLegalErrorMessage(error.message)} raw />}
    </SectionWrapper>
  )
}, "PlayerSearch")

const AgeForm = reatomComponent(({ ctx }) => {
  const legal = ctx.spy(adminLegalState.legal)
  const selected = ctx.spy(adminLegalState.ageBand)
  const pending = ctx.spy(adminLegal.saveAgeBand.statusesAtom).isPending
  if (!legal) return null

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-neutral-800 p-2.5">
      <Typography className="text-xs font-semibold text-neutral-300">
        {translate["payments.admin.player.age-band"]()}
      </Typography>
      <div className="flex flex-wrap gap-1.5">
        {AGE_BANDS.map((band: AgeBand) => (
          <Button
            key={band}
            background={selected === band ? "white" : "default"}
            className="h-8 px-3 text-xs font-semibold"
            onClick={() => adminLegalState.ageBand(ctx, band)}
          >
            {ageBandLabel(band)}
          </Button>
        ))}
      </div>
      <Button
        background="white"
        withSpinner
        isLoading={pending}
        className="h-8 w-fit px-3 text-xs font-semibold"
        disabled={!selected || pending}
        onClick={() => adminLegal.saveAgeBand(ctx)}
      >
        {translate["payments.admin.player.age-save"]()}
      </Button>
    </div>
  )
}, "AdminLegalAgeForm")

const LimitsForm = reatomComponent(({ ctx }) => {
  const legal = ctx.spy(adminLegalState.legal)
  const blocked = ctx.spy(adminLegalState.limits.blocked)
  const daily = ctx.spy(adminLegalState.limits.daily)
  const monthly = ctx.spy(adminLegalState.limits.monthly)
  const valid = ctx.spy(adminLimitsValidAtom)
  const pending = ctx.spy(adminLegal.saveLimits.statusesAtom).isPending
  if (!legal) return null

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-neutral-800 p-2.5">
      <Typography className="text-xs font-semibold text-neutral-300">
        {translate["payments.admin.player.limits-title"]()}
      </Typography>
      <div className="flex items-center gap-2">
        <Checkbox.Root
          id="admin-legal-blocked"
          checked={blocked}
          onCheckedChange={({ checked }) => {
            if (typeof checked === "boolean") adminLegalState.limits.blocked(ctx, checked)
          }}
          className={checkboxVariant.root()}
        >
          <Checkbox.Control className={checkboxVariant.control({ variant: "filled" })}>
            <Checkbox.Indicator className={checkboxVariant.indicator()}>
              <CheckboxIndicatorIcon />
            </Checkbox.Indicator>
          </Checkbox.Control>
          <Checkbox.HiddenInput />
        </Checkbox.Root>
        <label htmlFor="checkbox:admin-legal-blocked:input" className="cursor-pointer select-none text-sm text-neutral-200">
          {translate["payments.admin.player.blocked-toggle"]()}
        </label>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label={translate["payments.admin.player.daily-limit"]()}>
          <Input
            value={daily}
            onChange={(event) => adminLegalState.limits.daily(ctx, event.target.value.replace(/[^0-9.,]/g, ""))}
            placeholder={translate["payments.admin.player.no-limit"]()}
            inputMode="decimal"
            className="h-9"
          />
        </Field>
        <Field label={translate["payments.admin.player.monthly-limit"]()}>
          <Input
            value={monthly}
            onChange={(event) => adminLegalState.limits.monthly(ctx, event.target.value.replace(/[^0-9.,]/g, ""))}
            placeholder={translate["payments.admin.player.no-limit"]()}
            inputMode="decimal"
            className="h-9"
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-neutral-500">
          {translate["payments.admin.player.limits-hint"]()}
        </span>
        <Button
          background="white"
          withSpinner
          isLoading={pending}
          className="h-8 px-3 text-xs font-semibold"
          disabled={!valid || pending}
          onClick={() => adminLegal.saveLimits(ctx)}
        >
          {translate["payments.admin.player.limits-save"]()}
        </Button>
      </div>
    </div>
  )
}, "AdminLegalLimitsForm")

const ConsentHistory = ({ consents, activeVersion }: {
  consents: AdminConsent[]
  activeVersion: string | null
}) => {
  if (consents.length === 0) {
    return <Noop title={translate["payments.admin.consent.empty"]()} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="*:font-semibold *:text-sm">
          <TableHead>{translate["payments.admin.consent.version"]()}</TableHead>
          <TableHead>{translate["payments.admin.consent.text-hash"]()}</TableHead>
          <TableHead>{translate["payments.admin.consent.confirmed-by"]()}</TableHead>
          <TableHead>{translate["payments.admin.consent.confirmed-at"]()}</TableHead>
          <TableHead>{translate["payments.admin.consent.revoked-at"]()}</TableHead>
          <TableHead>{translate["payments.admin.consent.status"]()}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {consents.map((consent) => {
          const active = !consent.revokedAt
            && activeVersion !== null
            && consent.version === activeVersion

          return (
            <TableRow key={consent.id}>
              <TableCell>{consent.version}</TableCell>
              <TableCell className="max-w-40 truncate font-mono text-xs" title={consent.textHash}>
                {consent.textHash}
              </TableCell>
              <TableCell>{consent.confirmedBy}</TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(consent.confirmedAt)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(consent.revokedAt)}</TableCell>
              <TableCell>
                <Badge positive={active}>
                  {active
                    ? translate["payments.admin.consent.active"]()
                    : translate["payments.admin.consent.revoked"]()}
                </Badge>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

const ConsentForm = reatomComponent(({ ctx }) => {
  const legal = ctx.spy(adminLegalState.legal)
  const version = ctx.spy(adminLegalState.consent.version)
  const text = ctx.spy(adminLegalState.consent.text)
  const textHash = ctx.spy(adminLegalState.consent.textHash)
  const confirmedBy = ctx.spy(adminLegalState.consent.confirmedBy)
  const valid = ctx.spy(adminConsentValidAtom)
  const pending = ctx.spy(adminLegal.recordConsent.statusesAtom).isPending
  const hashing = ctx.spy(adminLegal.hashConsentText.statusesAtom).isPending
  const revoking = ctx.spy(adminLegal.revokeConsent.statusesAtom).isPending

  if (!legal) return null

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-neutral-800 p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Typography className="text-xs font-semibold text-neutral-300">
            {translate["payments.admin.consent.title"]()}
          </Typography>
          <Badge positive={legal.consentActive}>
            {legal.consentActive
              ? translate["payments.admin.consent.active"]()
              : translate["payments.admin.player.consent-none"]()}
          </Badge>
          {legal.consentVersion && (
            <span className="text-[11px] text-neutral-500">
              {translate["payments.admin.consent.version"]()}: {legal.consentVersion}
            </span>
          )}
        </div>
        {legal.consentActive && (
          <Button
            background="default"
            variant="danger"
            withSpinner
            isLoading={revoking}
            className="h-8 px-3 text-xs font-semibold"
            disabled={revoking}
            onClick={() => adminLegal.confirmRevokeConsent(ctx)}
          >
            {translate["payments.admin.consent.revoke"]()}
          </Button>
        )}
      </div>
      <Field label={translate["payments.admin.consent.text"]()}>
        <textarea
          value={text}
          onChange={(event) => adminLegalState.consent.text(ctx, event.target.value)}
          placeholder={translate["payments.admin.consent.text-placeholder"]()}
          className={TEXTAREA_CLASS}
          maxLength={20000}
        />
      </Field>
      <Button
        background="default"
        withSpinner
        isLoading={hashing}
        className="h-8 w-fit px-3 text-xs font-semibold"
        disabled={!text.trim() || hashing}
        onClick={() => adminLegal.hashConsentText(ctx)}
      >
        {translate["payments.admin.consent.hash-from-text"]()}
      </Button>
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label={translate["payments.admin.consent.version"]()}>
          <Input
            value={version}
            onChange={(event) => adminLegalState.consent.version(ctx, event.target.value)}
            placeholder={translate["payments.admin.consent.version-placeholder"]()}
            maxLength={64}
            className="h-9"
          />
        </Field>
        <Field label={translate["payments.admin.consent.text-hash"]()}>
          <Input
            value={textHash}
            onChange={(event) => adminLegalState.consent.textHash(ctx, event.target.value)}
            placeholder={translate["payments.admin.consent.text-hash-placeholder"]()}
            maxLength={128}
            className="h-9 font-mono"
          />
        </Field>
        <Field label={translate["payments.admin.consent.confirmed-by"]()}>
          <Input
            value={confirmedBy}
            onChange={(event) => adminLegalState.consent.confirmedBy(ctx, event.target.value)}
            placeholder={translate["payments.admin.consent.confirmed-by-placeholder"]()}
            maxLength={128}
            className="h-9"
          />
        </Field>
      </div>
      <Button
        background="white"
        withSpinner
        isLoading={pending}
        className="h-8 w-fit px-3 text-xs font-semibold"
        disabled={!valid || pending}
        onClick={() => adminLegal.recordConsent(ctx)}
      >
        {translate["payments.admin.consent.record"]()}
      </Button>
      <ConsentHistory consents={ctx.spy(adminLegalState.consents)} activeVersion={legal.consentVersion} />
    </div>
  )
}, "AdminLegalConsentForm")

const PlayerLegal = reatomComponent(({ ctx }) => {
  const legal = ctx.spy(adminLegalState.legal)

  if (!legal) {
    return (
      <SectionWrapper className="flex flex-col gap-2">
        <Noop title={translate["payments.admin.player.empty"]()} />
      </SectionWrapper>
    )
  }

  const dailyLimit = legal.dailyLimitMinor === null
    ? translate["payments.admin.player.no-limit"]()
    : formatRub(legal.dailyLimitMinor)
  const monthlyLimit = legal.monthlyLimitMinor === null
    ? translate["payments.admin.player.no-limit"]()
    : formatRub(legal.monthlyLimitMinor)

  return (
    <SectionWrapper className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography className="text-sm font-semibold">
          {translate["payments.admin.player.title"]()}
        </Typography>
        <span className="text-xs font-semibold text-neutral-300">{legal.nickname}</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <StatCell label={translate["payments.admin.player.age-band"]()} value={ageBandLabel(legal.ageBand)} />
        <StatCell label={translate["payments.admin.player.blocked"]()} value={legal.purchasesBlocked ? "✓" : "—"} />
        <StatCell label={translate["payments.admin.player.daily-limit"]()} value={dailyLimit} />
        <StatCell label={translate["payments.admin.player.monthly-limit"]()} value={monthlyLimit} />
      </div>
      <div className="grid gap-2 lg:grid-cols-2">
        <AgeForm />
        <LimitsForm />
      </div>
      <ConsentForm />
    </SectionWrapper>
  )
}, "AdminPlayerLegal")

const OfferRow = ({ offer, current }: { offer: AdminOffer, current: boolean }) => (
  <TableRow className={current ? "bg-green-500/5" : undefined}>
    <TableCell>
      <div className="flex items-center gap-2 whitespace-nowrap">
        <span className="font-semibold">{offer.version}</span>
        {current && (
          <Badge positive>{translate["payments.admin.offers.current"]()}</Badge>
        )}
      </div>
    </TableCell>
    <TableCell className="max-w-40 truncate font-mono text-xs" title={offer.textHash}>
      {offer.textHash}
    </TableCell>
    <TableCell className="max-w-52 truncate">
      {offer.textUrl
        ? (
          <a href={offer.textUrl} target="_blank" rel="noreferrer" className="text-green-400 hover:text-green-300">
            {offer.textUrl}
          </a>
        )
        : <span className="text-neutral-500">—</span>}
    </TableCell>
    <TableCell className="whitespace-nowrap">{formatDate(offer.effectiveFrom)}</TableCell>
    <TableCell className="whitespace-nowrap">{formatDate(offer.createdAt)}</TableCell>
  </TableRow>
)

const OffersSection = reatomComponent(({ ctx }) => {
  const offers = ctx.spy(adminLegalState.offers)
  const current = ctx.spy(adminLegalState.currentOffer)
  const version = ctx.spy(adminLegalState.offerForm.version)
  const text = ctx.spy(adminLegalState.offerForm.text)
  const textHash = ctx.spy(adminLegalState.offerForm.textHash)
  const textUrl = ctx.spy(adminLegalState.offerForm.textUrl)
  const effectiveFrom = ctx.spy(adminLegalState.offerForm.effectiveFrom)
  const valid = ctx.spy(adminOfferValidAtom)
  const pending = ctx.spy(adminLegal.publishOffer.statusesAtom).isPending
  const hashing = ctx.spy(adminLegal.hashOfferText.statusesAtom).isPending
  const loading = ctx.spy(adminLegal.loadOffers.statusesAtom).isPending

  return (
    <SectionWrapper className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography className="text-sm font-semibold">
          {translate["payments.admin.offers.title"]()}
        </Typography>
        <Button
          background="default"
          className="h-8 px-3 text-xs"
          disabled={loading}
          onClick={() => adminLegal.loadOffers(ctx)}
        >
          {loading ? translate["shared.loading"]() : translate["payments.topup.history.refresh"]()}
        </Button>
      </div>
      {offers.length === 0
        ? <Noop title={translate["payments.admin.offers.empty"]()} />
        : (
          <Table>
            <TableHeader>
              <TableRow className="*:font-semibold *:text-sm">
                <TableHead>{translate["payments.admin.offers.version"]()}</TableHead>
                <TableHead>{translate["payments.admin.offers.text-hash"]()}</TableHead>
                <TableHead>{translate["payments.admin.offers.text-url"]()}</TableHead>
                <TableHead>{translate["payments.admin.offers.effective-from"]()}</TableHead>
                <TableHead>{translate["payments.admin.offers.created-at"]()}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {offers.map((offer) => (
                <OfferRow
                  key={`${offer.version}:${offer.effectiveFrom}`}
                  offer={offer}
                  current={Boolean(current
                    && current.version === offer.version
                    && current.effectiveFrom === offer.effectiveFrom)}
                />
              ))}
            </TableBody>
          </Table>
        )}
      <div className="flex flex-col gap-2 rounded-xl border border-neutral-800 p-2.5">
        <div className="flex flex-col gap-0.5">
          <Typography className="text-xs font-semibold text-neutral-300">
            {translate["payments.admin.offers.publish"]()}
          </Typography>
          <span className="text-[11px] text-neutral-500">
            {translate["payments.admin.offers.publish-hint"]()}
          </span>
        </div>
        <Field label={translate["payments.admin.offers.text"]()}>
          <textarea
            value={text}
            onChange={(event) => adminLegalState.offerForm.text(ctx, event.target.value)}
            placeholder={translate["payments.admin.offers.text-placeholder"]()}
            className={TEXTAREA_CLASS}
            maxLength={50000}
          />
        </Field>
        <Button
          background="default"
          withSpinner
          isLoading={hashing}
          className="h-8 w-fit px-3 text-xs font-semibold"
          disabled={!text.trim() || hashing}
          onClick={() => adminLegal.hashOfferText(ctx)}
        >
          {translate["payments.admin.offers.hash-from-text"]()}
        </Button>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={translate["payments.admin.offers.version"]()}>
            <Input
              value={version}
              onChange={(event) => adminLegalState.offerForm.version(ctx, event.target.value)}
              placeholder={translate["payments.admin.offers.version-placeholder"]()}
              maxLength={64}
              className="h-9"
            />
          </Field>
          <Field label={translate["payments.admin.offers.text-hash"]()}>
            <Input
              value={textHash}
              onChange={(event) => adminLegalState.offerForm.textHash(ctx, event.target.value)}
              placeholder={translate["payments.admin.offers.text-hash-placeholder"]()}
              maxLength={128}
              className="h-9 font-mono"
            />
          </Field>
          <Field label={translate["payments.admin.offers.text-url"]()}>
            <Input
              value={textUrl}
              onChange={(event) => adminLegalState.offerForm.textUrl(ctx, event.target.value)}
              placeholder={translate["payments.admin.offers.text-url-placeholder"]()}
              maxLength={512}
              className="h-9"
            />
          </Field>
          <Field label={translate["payments.admin.offers.effective-from"]()}>
            <Input
              type="datetime-local"
              value={effectiveFrom}
              onChange={(event) => adminLegalState.offerForm.effectiveFrom(ctx, event.target.value)}
              className="h-9"
            />
          </Field>
        </div>
        <Button
          background="white"
          withSpinner
          isLoading={pending}
          className="h-8 w-fit px-3 text-xs font-semibold"
          disabled={!valid || pending}
          onClick={() => adminLegal.publishOffer(ctx)}
        >
          {translate["payments.admin.offers.publish"]()}
        </Button>
      </div>
    </SectionWrapper>
  )
}, "AdminOffers")

const ProviderToggle = reatomComponent<{ provider: AdminProvider }>(({ ctx, provider }) => {
  const pending = ctx.spy(adminLegal.toggleProvider.statusesAtom).isPending

  const disabled = !provider.configured || pending
  const statusLabel = !provider.configured
    ? translate["payments.admin.providers.not-configured"]()
    : provider.enabled
      ? translate["payments.admin.providers.enabled"]()
      : translate["payments.admin.providers.disabled"]()

  return (
    <div className="flex items-center gap-2">
      <Switch
        checked={provider.configured && provider.enabled}
        disabled={disabled}
        aria-label={translate["payments.admin.providers.toggle"]({ name: provider.name })}
        onCheckedChange={({ checked }) => {
          if (typeof checked === "boolean") {
            adminLegal.toggleProvider(ctx, { provider: provider.name, enabled: checked })
          }
        }}
      />
      <span className="text-xs text-neutral-400">
        {!provider.configured
          ? translate["payments.admin.providers.not-configured"]()
          : provider.enabled
            ? translate["payments.admin.providers.enabled"]()
            : translate["payments.admin.providers.disabled"]()}
      </span>
    </div>
  )
}, "AdminProviderToggle")

const ProviderRow = ({ provider }: { provider: AdminProvider }) => (
  <TableRow>
    <TableCell className="font-semibold">{provider.name}</TableCell>
    <TableCell className="text-xs text-neutral-400">
      {provider.currencies.length > 0 ? provider.currencies.join(", ") : "—"}
    </TableCell>
    <TableCell>
      <Badge positive={provider.configured}>
        {provider.configured
          ? translate["payments.admin.providers.configured"]()
          : translate["payments.admin.providers.not-configured"]()}
      </Badge>
    </TableCell>
    <TableCell>
      <ProviderToggle provider={provider} />
    </TableCell>
  </TableRow>
)

const ProvidersSection = reatomComponent(({ ctx }) => {
  const providers = ctx.spy(adminLegalState.providers)

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <Typography className="text-sm font-semibold">
        {translate["payments.admin.providers.title"]()}
      </Typography>
      {providers.length === 0
        ? <Noop title={translate["payments.admin.providers.empty"]()} />
        : (
          <Table>
            <TableHeader>
              <TableRow className="*:font-semibold *:text-sm">
                <TableHead>{translate["payments.admin.providers.name"]()}</TableHead>
                <TableHead>{translate["payments.admin.providers.currencies"]()}</TableHead>
                <TableHead>{translate["payments.admin.providers.configured"]()}</TableHead>
                <TableHead>{translate["payments.admin.providers.enabled"]()}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {providers.map((provider) => (
                <ProviderRow key={provider.name} provider={provider} />
              ))}
            </TableBody>
          </Table>
        )}
    </SectionWrapper>
  )
}, "AdminProviders")

const ORDERS_TAB: AdminLegalTab = "orders"
const PLAYER_TAB: AdminLegalTab = "player"
const OFFERS_TAB: AdminLegalTab = "offers"
const PROVIDERS_TAB: AdminLegalTab = "providers"

const TABS: { value: AdminLegalTab, label: () => string }[] = [
  { value: ORDERS_TAB, label: () => translate["payments.admin.tabs.orders"]() },
  { value: PLAYER_TAB, label: () => translate["payments.admin.tabs.player"]() },
  { value: OFFERS_TAB, label: () => translate["payments.admin.tabs.offers"]() },
  { value: PROVIDERS_TAB, label: () => translate["payments.admin.tabs.providers"]() },
]

const OrdersTab = reatomComponent(({ ctx }) => {
  useUpdate((ctx) => {
    economy.loadOrders(ctx)
  }, [])

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <FakePaymentSection />
      <OrdersSection />
    </div>
  )
}, "AdminPaymentsOrdersTab")

export const PrivateLegal = reatomComponent(({ ctx }) => {
  const tab = ctx.spy(adminLegalState.tab)

  useUpdate((ctx) => {
    adminLegal.loadOffers(ctx)
    adminLegal.loadProviders(ctx)
  }, [])

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="flex w-full flex-wrap gap-1 rounded-xl bg-neutral-900 p-1">
        {TABS.map((item) => (
          <Button
            key={item.value}
            background={tab === item.value ? "white" : "default"}
            className="h-8 flex-1 px-3 text-xs sm:flex-none"
            onClick={() => adminLegalState.tab(ctx, item.value)}
          >
            {item.label()}
          </Button>
        ))}
      </div>
      {tab === ORDERS_TAB && <OrdersTab />}
      {tab === PLAYER_TAB && (
        <>
          <PlayerSearch />
          <PlayerLegal />
        </>
      )}
      {tab === OFFERS_TAB && <OffersSection />}
      {tab === PROVIDERS_TAB && <ProvidersSection />}
    </div>
  )
}, "PrivateLegal")
