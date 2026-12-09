import { reatomComponent, useUpdate } from "@reatom/npm-react"
import type { ReactNode } from "react"
import { Checkbox } from "@ark-ui/react/checkbox"
import { Select, createListCollection } from "@ark-ui/react/select"
import { Portal } from "@ark-ui/react/portal"
import { Link } from "@/shared/components/config/link/link"
import { WalletStrip } from "@/shared/components/app/wallet/components/wallet-strip"
import { Button } from "@/shared/ui/button"
import { CardWithBorder } from "@/shared/ui/card-with-border"
import { CheckboxIndicatorIcon, checkboxVariant } from "@/shared/ui/checkbox"
import { ErrorBlock } from "@/shared/ui/error-block"
import { Icon } from "@/shared/ui/icon"
import { Input } from "@/shared/ui/input"
import { Noop } from "@/shared/ui/noop"
import { PageLoader } from "@/shared/ui/page-loader"
import { selectContentBaseStyle, selectVariant } from "@/shared/ui/select"
import { Skeleton } from "@/shared/ui/skeleton"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/shared/ui/table"
import { Typography } from "@/shared/ui/typography"
import { translate } from "@/shared/locales/helpers"
import { settings } from "@/shared/components/app/settings/models/settings.model"
import {
  MAX_AMOUNT_RUB, MIN_AMOUNT_RUB, PRESET_AMOUNTS,
  type PaymentOrder,
  paymentErrorMessage, topup, topupBootErrorAtom, topupBootLoadingAtom,
  topupGateAtom, topupProvidersAtom,
  topupState, topupValidationAtom,
} from "../models/topup.model"
import { formatBelkoin, formatNumber, formatRub } from "../models/labels"
import { PaymentStatusBadge, RefundStatusBadge } from "./status-badge"

const TopupNotice = ({ title, description, children }: {
  title: string
  description: string
  children?: ReactNode
}) => (
  <section className="flex flex-col gap-2 rounded-xl bg-neutral-900 p-3 sm:p-4">
    <Typography className="text-base font-semibold">{title}</Typography>
    <Typography className="text-sm text-neutral-400">{description}</Typography>
    {children}
  </section>
)

const ProviderSelect = reatomComponent(({ ctx }) => {
  const providers = ctx.spy(topupProvidersAtom)
  const selected = ctx.spy(topupState.provider)
  const validation = ctx.spy(topupValidationAtom)

  const items = providers.map((provider) => ({
    label: provider.name.toUpperCase(),
    value: provider.name,
    disabled: !provider.configured,
  }))
  const collection = createListCollection({ items })

  if (providers.length === 0) {
    return (
      <div className="flex flex-col gap-1">
        <Typography className="text-xs text-neutral-400">
          {translate["payments.topup.provider.label"]()}
        </Typography>
        <div className="flex items-center gap-2 rounded-xl bg-neutral-800 px-4 py-2.5 text-sm text-neutral-400">
          <Icon name="sprite:credit-card-pay" className="size-4" />
          {translate["payments.topup.provider.empty"]()}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <Typography className="text-xs text-neutral-400">
        {translate["payments.topup.provider.label"]()}
      </Typography>
      <Select.Root
        collection={collection}
        value={selected ? [selected] : []}
        onValueChange={({ value }) => {
          if (value[0]) topupState.provider(ctx, value[0])
        }}
      >
        <Select.Control className={selectVariant.control()}>
          <Select.Trigger className={selectVariant.trigger()}>
            <Select.ValueText placeholder={translate["payments.topup.provider.empty"]()} />
          </Select.Trigger>
          <div className={selectVariant.indicators()}>
            <Select.Indicator className={selectVariant.indicator()}>
              <Icon name="sprite:selector" className="size-5" />
            </Select.Indicator>
          </div>
        </Select.Control>
        <Portal>
          <Select.Positioner>
            <Select.Content className={selectVariant.content()} style={selectContentBaseStyle}>
              <Select.ItemGroup className={selectVariant.itemGroup()}>
                {items.map((item) => (
                  <Select.Item
                    key={item.value}
                    item={item}
                    className={selectVariant.item("data-[disabled]:opacity-40")}
                  >
                    <Select.ItemText className={selectVariant.itemText()}>
                      {item.label}
                    </Select.ItemText>
                    <Select.ItemIndicator className={selectVariant.itemIndicator()}>
                      <Icon name="sprite:check" className="size-4" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.ItemGroup>
            </Select.Content>
          </Select.Positioner>
        </Portal>
        <Select.HiddenSelect />
      </Select.Root>
      {validation.providerError && (
        <span className="text-xs text-amber-400">{validation.providerError}</span>
      )}
    </div>
  )
}, "TopupProviderSelect")

const TopupQuote = reatomComponent(({ ctx }) => {
  const amount = ctx.spy(topupState.amount)
  const quote = ctx.spy(topupState.quote)
  const pending = ctx.spy(topup.loadQuote.statusesAtom).isPending

  const amountValue = Number(amount)
  const amountMinor = Math.round(amountValue * 100)
  const validAmount = amountValue >= MIN_AMOUNT_RUB && amountValue <= MAX_AMOUNT_RUB
  const matches = quote !== null && quote.amountMinor === amountMinor

  if (!validAmount) return null
  if (pending && !matches) {
    return (
      <span className="text-xs text-neutral-500">
        {translate["payments.topup.quote-pending"]()}
      </span>
    )
  }
  if (!matches) return null

  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-sm font-semibold text-green-400">
        {translate["payments.topup.quote"]({ belkoin: formatBelkoin(quote.belkoin) })}
      </span>
      <span className="text-xs text-neutral-500">
        {translate["payments.topup.quote-rate"]({ rate: formatNumber(quote.rate, { maximumFractionDigits: 4 }) })}
      </span>
    </div>
  )
}, "TopupQuote")

const TopupOfferCheckbox = reatomComponent<{ version: string, textUrl: string | null }>(({
  ctx, version, textUrl,
}) => {
  const accepted = ctx.spy(topupState.offerAccepted)

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-800/30 p-3">
      <Checkbox.Root
        id="topup-offer"
        checked={accepted}
        onCheckedChange={({ checked }) => {
          if (typeof checked === "boolean") topupState.offerAccepted(ctx, checked)
        }}
        className="flex cursor-pointer items-start gap-2"
      >
        <Checkbox.Control className={`${checkboxVariant.control({ variant: "filled" })} mt-0.5`}>
          <Checkbox.Indicator className={checkboxVariant.indicator()}>
            <CheckboxIndicatorIcon />
          </Checkbox.Indicator>
        </Checkbox.Control>
        <Checkbox.Label className="flex select-none flex-col gap-1 text-sm leading-5 text-neutral-300">
          <span>{translate["payments.topup.offer.accept"]({ version })}</span>
          {textUrl && (
            <a
              href={textUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-green-400 hover:text-green-300"
            >
              {translate["payments.topup.offer.link"]()}
            </a>
          )}
        </Checkbox.Label>
        <Checkbox.HiddenInput />
      </Checkbox.Root>
    </div>
  )
}, "TopupOfferCheckbox")

const TopupForm = reatomComponent(({ ctx }) => {
  const amount = ctx.spy(topupState.amount)
  const contactType = ctx.spy(topupState.contactType)
  const contact = ctx.spy(topupState.contact)
  const offer = ctx.spy(topupState.offer)
  const legal = ctx.spy(topupState.legal)
  const validation = ctx.spy(topupValidationAtom)
  const pending = ctx.spy(topup.submit.statusesAtom).isPending
  const error = ctx.spy(topup.submit.errorAtom)
  const lastOrder = ctx.spy(topupState.lastOrder)

  if (!offer) return null

  const isMinor = Boolean(legal?.ageBand && legal.ageBand !== "18+")

  return (
    <CardWithBorder contentClassName="flex flex-col gap-4 p-3 sm:p-4">
      <div className="flex flex-col gap-1">
        <Typography className="text-base font-semibold">
          {translate["payments.topup.form-title"]()}
        </Typography>
        <Typography className="text-xs text-neutral-400">
          {translate["payments.topup.form-description"]()}
        </Typography>
      </div>
      {isMinor && legal?.consentActive && legal.consentVersion && (
        <span className="text-xs font-medium text-green-400">
          {translate["payments.topup.consent.active"]({ version: legal.consentVersion })}
        </span>
      )}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography className="text-xs text-neutral-400">
            {translate["payments.topup.amount.label"]()}
          </Typography>
          <span className="text-[11px] text-neutral-500">
            {translate["payments.topup.amount.hint"]()}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_AMOUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              data-state={amount === String(preset)}
              onClick={() => topup.setAmount(ctx, String(preset))}
              className="rounded-lg border border-neutral-800 bg-neutral-800/50 px-3 py-1.5
                text-sm font-semibold text-neutral-300 duration-150 hover:border-neutral-700
                data-[state=true]:border-green-700 data-[state=true]:bg-green-500/10
                data-[state=true]:text-neutral-50"
            >
              {translate["payments.topup.preset"]({ amount: formatNumber(preset) })}
            </button>
          ))}
        </div>
        <Input
          value={amount}
          onChange={(event) => topup.setAmount(ctx, event.target.value)}
          placeholder={translate["payments.topup.amount.placeholder"]()}
          inputMode="numeric"
          maxLength={6}
          aria-label={translate["payments.topup.amount.custom"]()}
        />
        {validation.amountError && (
          <span className="text-xs text-red">{validation.amountError}</span>
        )}
        <TopupQuote />
      </div>
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <div className="flex flex-col gap-1">
          <Typography className="text-xs text-neutral-400">
            {translate["payments.topup.contact.label"]()}
          </Typography>
          <div className="flex items-center gap-1 rounded-xl bg-neutral-800 p-1">
            {(["email", "phone"] as const).map((type) => (
              <button
                key={type}
                type="button"
                data-state={contactType === type}
                onClick={() => topupState.contactType(ctx, type)}
                className="flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold
                  text-neutral-300 duration-150 hover:bg-neutral-700
                  data-[state=true]:bg-neutral-50 data-[state=true]:text-neutral-950"
              >
                {type === "email"
                  ? translate["payments.topup.contact.email"]()
                  : translate["payments.topup.contact.phone"]()}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <Typography className="text-xs text-neutral-400">
            {contactType === "email"
              ? translate["payments.topup.contact.email-placeholder"]()
              : translate["payments.topup.contact.phone-placeholder"]()}
          </Typography>
          <Input
            value={contact}
            onChange={(event) => topupState.contact(ctx, event.target.value)}
            type={contactType === "email" ? "email" : "tel"}
            inputMode={contactType === "email" ? "email" : "tel"}
            placeholder={contactType === "email"
              ? translate["payments.topup.contact.email-placeholder"]()
              : translate["payments.topup.contact.phone-placeholder"]()}
          />
          <span className="text-[11px] text-neutral-500">
            {translate["payments.topup.contact.hint"]()}
          </span>
          {validation.contactError && (
            <span className="text-xs text-red">{validation.contactError}</span>
          )}
        </div>
      </div>
      <ProviderSelect />
      <TopupOfferCheckbox version={offer.version} textUrl={offer.textUrl} />
      {error && <ErrorBlock title={paymentErrorMessage(error.message)} raw />}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          background="positive"
          withSpinner
          isLoading={pending}
          className="h-11 px-5 text-sm font-semibold"
          disabled={!validation.canSubmit || pending}
          onClick={() => topup.submit(ctx)}
        >
          {pending
            ? translate["payments.topup.submit-pending"]()
            : translate["payments.topup.submit"]()}
        </Button>
      </div>
      {lastOrder && !lastOrder.payUrl && (
        <div className="flex flex-col gap-1 rounded-xl border border-neutral-800 bg-neutral-800/40 p-3">
          <span className="text-sm font-semibold text-neutral-50">
            {translate["payments.topup.invoice.no-pay-url"]()}
          </span>
          <span className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
            {translate["payments.topup.history.order"]()}: {lastOrder.orderId}
            <PaymentStatusBadge status={lastOrder.status} />
          </span>
          <Link
            href={`/store/order/${lastOrder.orderId}`}
            className="text-xs font-semibold text-green-400 hover:text-green-300"
          >
            {translate["payments.topup.invoice.open"]()}
          </Link>
        </div>
      )}
    </CardWithBorder>
  )
}, "TopupForm")

const TopupHistoryRow = ({ order }: { order: PaymentOrder }) => (
  <TableRow>
    <TableCell className="font-mono text-xs text-neutral-400">{order.orderId}</TableCell>
    <TableCell>{order.provider}</TableCell>
    <TableCell><PaymentStatusBadge status={order.status} /></TableCell>
    <TableCell className="whitespace-nowrap">{formatRub(order.amountMinor)}</TableCell>
    <TableCell>{formatBelkoin(order.belkoin)}</TableCell>
    <TableCell>
      {order.refundStatus && order.refundStatus !== "none"
        ? <RefundStatusBadge status={order.refundStatus} />
        : <span className="text-neutral-500">—</span>}
    </TableCell>
    <TableCell className="text-right">
      <Link
        href={`/store/order/${order.orderId}`}
        className="text-xs font-semibold text-green-400 hover:text-green-300"
      >
        {translate["payments.topup.history.open"]()}
      </Link>
    </TableCell>
  </TableRow>
)

const TopupHistoryCard = ({ order }: { order: PaymentOrder }) => (
  <div className="flex flex-col gap-2 rounded-xl border border-neutral-800 bg-neutral-800/30 p-3 sm:hidden">
    <div className="flex items-center justify-between gap-2">
      <span className="truncate font-mono text-xs text-neutral-400">{order.orderId}</span>
      <PaymentStatusBadge status={order.status} />
    </div>
    <div className="flex items-center justify-between gap-2 text-sm">
      <span className="font-semibold text-neutral-50">{formatRub(order.amountMinor)}</span>
      <span className="text-neutral-400">{formatBelkoin(order.belkoin)} BELKOIN</span>
    </div>
    <div className="flex items-center justify-between gap-2">
      <span className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
        {order.provider}
        {order.refundStatus && order.refundStatus !== "none" && (
          <RefundStatusBadge status={order.refundStatus} />
        )}
      </span>
      <Link
        href={`/store/order/${order.orderId}`}
        className="text-xs font-semibold text-green-400 hover:text-green-300"
      >
        {translate["payments.topup.history.open"]()}
      </Link>
    </div>
  </div>
)

const TopupHistory = reatomComponent(({ ctx }) => {
  const orders = ctx.spy(topupState.orders)
  const firstPending = ctx.spy(topup.loadOrders.statusesAtom).isFirstPending
  const pending = ctx.spy(topup.loadOrders.statusesAtom).isPending
  const error = ctx.spy(topup.loadOrders.errorAtom)

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-neutral-900 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography className="text-base font-semibold">
          {translate["payments.topup.history.title"]()}
        </Typography>
        <Button
          background="default"
          className="h-8 px-3 text-xs"
          disabled={pending}
          onClick={() => topup.loadOrders(ctx)}
        >
          {pending
            ? translate["shared.loading"]()
            : translate["payments.topup.history.refresh"]()}
        </Button>
      </div>
      {error && <ErrorBlock title={error.message} />}
      {firstPending && <Skeleton className="h-24 w-full" />}
      {!firstPending && orders.length === 0 && (
        <Noop title={translate["payments.topup.history.empty"]()} />
      )}
      {orders.length > 0 && (
        <>
          <div className="flex flex-col gap-2 sm:hidden">
            {orders.map((order) => <TopupHistoryCard key={order.orderId} order={order} />)}
          </div>
          <div className="hidden overflow-x-auto sm:block">
            <Table>
              <TableHeader>
                <TableRow className="*:font-semibold *:text-sm">
                  <TableHead>{translate["payments.topup.history.order"]()}</TableHead>
                  <TableHead>{translate["payments.topup.history.provider"]()}</TableHead>
                  <TableHead>{translate["payments.topup.history.status"]()}</TableHead>
                  <TableHead>{translate["payments.topup.history.amount"]()}</TableHead>
                  <TableHead>{translate["payments.topup.history.belkoin"]()}</TableHead>
                  <TableHead>{translate["payments.topup.history.refund"]()}</TableHead>
                  <TableHead className="text-right">
                    {translate["payments.topup.history.open"]()}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => <TopupHistoryRow key={order.orderId} order={order} />)}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </section>
  )
}, "TopupHistory")

const GateNotice = reatomComponent(({ ctx }) => {
  const gate = ctx.spy(topupGateAtom)
  const offer = ctx.spy(topupState.offer)

  if (gate === "unavailable") {
    if (!offer) {
      return (
        <TopupNotice
          title={translate["payments.topup.offer.missing"]()}
          description={translate["payments.topup.offer.missing-description"]()}
        />
      )
    }

    return (
      <TopupNotice
        title={translate["payments.topup.provider.soon"]()}
        description={translate["payments.topup.provider.soon-description"]()}
      />
    )
  }

  if (gate === "age") {
    return (
      <TopupNotice
        title={translate["payments.topup.age.gate-title"]()}
        description={translate["payments.topup.age.gate-description"]()}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button
            background="white"
            className="h-9 px-3 text-xs font-semibold"
            onClick={() => settings.openAgeSettings(ctx)}
          >
            {translate["payments.topup.age.open-settings"]()}
          </Button>
          <Button
            background="default"
            className="h-9 px-3 text-xs font-semibold"
            onClick={() => topup.loadLegal(ctx)}
          >
            {translate["payments.topup.age.recheck"]()}
          </Button>
        </div>
        <span className="text-xs text-neutral-500">
          {translate["payments.topup.age.minor-support"]()}
        </span>
      </TopupNotice>
    )
  }

  if (gate === "blocked") {
    return (
      <TopupNotice
        title={translate["payments.topup.blocked.title"]()}
        description={translate["payments.topup.blocked.description"]()}
      >
        <Link
          href="/report"
          className="w-fit text-xs font-semibold text-green-400 hover:text-green-300"
        >
          {translate["payments.topup.consent.support"]()}
        </Link>
      </TopupNotice>
    )
  }

  if (gate === "consent") {
    return (
      <TopupNotice
        title={translate["payments.topup.consent.title"]()}
        description={translate["payments.topup.consent.description"]()}
      >
        <Link
          href="/report"
          className="w-fit rounded-lg bg-neutral-800 px-3 py-1.5 text-xs
            font-semibold text-neutral-50 duration-150 hover:bg-neutral-700"
        >
          {translate["payments.topup.consent.support"]()}
        </Link>
      </TopupNotice>
    )
  }

  if (gate === "limit") {
    return (
      <TopupNotice
        title={translate["payments.topup.limit.title"]()}
        description={translate["payments.topup.limit.description"]()}
      >
        <Link
          href="/report"
          className="w-fit text-xs font-semibold text-green-400 hover:text-green-300"
        >
          {translate["payments.topup.consent.support"]()}
        </Link>
      </TopupNotice>
    )
  }

  return null
}, "TopupGateNotice")

export const Topup = reatomComponent(({ ctx }) => {
  useUpdate((ctx) => topup.init(ctx), [])

  const loading = ctx.spy(topupBootLoadingAtom)
  const bootError = ctx.spy(topupBootErrorAtom)
  const gate = ctx.spy(topupGateAtom)
  const legal = ctx.spy(topupState.legal)

  if (loading) return <PageLoader />

  if (!legal) {
    return (
      <div className="flex w-full flex-col items-start gap-3">
        <ErrorBlock title={translate["payments.topup.load-error"]()} />
        <Button background="default" onClick={() => topup.init(ctx)}>
          {translate["payments.topup.retry"]()}
        </Button>
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-6 pb-24 lg:pb-0">
      <div className="flex flex-col gap-1">
        <Typography className="text-3xl font-semibold">
          {translate["payments.topup.title"]()}
        </Typography>
        <Typography className="max-w-2xl text-sm text-neutral-400">
          {translate["payments.topup.description"]()}
        </Typography>
      </div>
      <WalletStrip />
      {bootError && <ErrorBlock title={bootError.message} />}
      <GateNotice />
      {gate === "ready" && <TopupForm />}
      <TopupHistory />
    </div>
  )
}, "Topup")
