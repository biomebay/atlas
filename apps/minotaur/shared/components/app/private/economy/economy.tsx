import { PERMISSION } from "@repo/shared/types/gen/api/permissions"
import { reatomComponent } from "@reatom/npm-react";
import { cn } from "cnfast";
import { Dialog } from "@ark-ui/react/dialog";
import { Portal } from "@ark-ui/react/portal";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Icon } from "@/shared/ui/icon";
import { Noop } from "@/shared/ui/noop";
import { ErrorBlock } from "@/shared/ui/error-block";
import { PageLoader } from "@/shared/ui/page-loader";
import { Typography } from "@/shared/ui/typography";
import { dialogVariant, DialogClose } from "@/shared/ui/dialog";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { SectionWrapper } from "../shared/components/ui";
import { currentUserState } from "@/shared/models/current-user/index.model";
import { belkoinImage, charismImage } from "@/shared/consts/images";
import { dayjs } from "@/shared/lib/dayjs";
import {
  CHARGEBACK_STATUSES,
  economy, economyBusyAtom, economyState,
  type ChargebackStatus, type EconomyCurrency, type EconomyOperation, type LedgerItem
} from "./models/economy.model";
import { translate } from "@/shared/locales/helpers";
import { chargebackStatusLabel } from "@/shared/components/app/payments/models/labels";
import { RefundStatusBadge } from "@/shared/components/app/payments/components/status-badge"
import { createTabbedPanel, type TabSection } from "../shared/models/factories/tabbed-panel";

export const CURRENCIES: EconomyCurrency[] = ["BELKOIN", "CHARISM"]

export const CURRENCY_LABEL: Record<string, string> = {
  BELKOIN: translate["panel.belkoin"](),
  CHARISM: translate["panel.charism"](),
}

export const CURRENCY_IMAGE: Record<EconomyCurrency, string> = {
  BELKOIN: belkoinImage,
  CHARISM: charismImage,
}

export const OPERATIONS: { label: string, value: EconomyOperation, icon: "sprite:plus" | "sprite:arrow-down" }[] = [
  { label: translate["panel.accrue"](), value: "credit", icon: "sprite:plus" },
  { label: translate["panel.write-off-2"](), value: "debit", icon: "sprite:arrow-down" },
]

const REASON_LABEL: Record<string, string> = {
  "migration": translate["panel.balance-migration"](),
  "admin.adjustment": translate["panel.admin-adjustment"](),
  "server.give_balance": translate["panel.server-grant"](),
  "referral:initiator": translate["panel.referral-initiator"](),
  "referral:recipient": translate["panel.referral-invited"](),
  "referral:bonus": translate["panel.referral-bonus"](),
  "store.purchase:BELKOIN": translate["panel.purchase-for-belkoin"](),
  "store.purchase:CHARISM": translate["panel.purchase-for-charism"](),
  "store.refund:BELKOIN": translate["panel.belkoin-refund"](),
  "store.refund:CHARISM": translate["panel.charism-refund"](),
}

export const number = new Intl.NumberFormat("ru-RU")

export const formatAmount = (value: number) => `${value > 0 ? "+" : ""}${number.format(value)}`

export function formatDate(value: string) {
  const date = dayjs(value)
  return date.isValid() ? date.format("DD.MM.YYYY HH:mm:ss") : "—"
}

export const reasonLabel = (reason: string) => REASON_LABEL[reason] ?? reason

export const sortArrow = (active: boolean, order: "asc" | "desc") => {
  if (!active) return ""
  return order === "desc" ? "↓" : "↑"
}

const MINOR_EXPONENT: Record<string, number> = { RUB: 2 }

export function formatMinor(amount: number, currency: string) {
  const exponent = MINOR_EXPONENT[currency] ?? 2
  return number.format(amount / 10 ** exponent)
}

export const SearchBar = reatomComponent(({ ctx }) => {
  const target = ctx.spy(economyState.target);
  const loading = ctx.spy(economy.search.statusesAtom).isPending;
  const error = ctx.spy(economy.search.errorAtom);

  const submit = () => {
    economyState.target(ctx, target.trim());
    economy.search(ctx, target);
  };

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <Typography className="text-sm font-semibold">
          {translate["panel.player"]()}
        </Typography>
        <Typography color="gray" className="text-xs">
          {translate["panel.find-a-player-to-see-the-wallet-and-the-log"]()}
        </Typography>
      </div>
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-center w-full"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Input
          value={target}
          onChange={(event) => economyState.target(ctx, event.target.value)}
          placeholder={translate["panel.player-nickname"]()}
          maxLength={32}
          className="h-8 flex-1"
        />
        <Button
          background="white"
          className="h-8 px-4 text-xs"
          disabled={loading || target.trim().length === 0}
        >
          {translate["panel.search"]()}
        </Button>
      </form>
      {error && !loading && <ErrorBlock title={error.message} />}
    </SectionWrapper>
  );
}, "EconomySearch");

export const WalletBalances = reatomComponent(({ ctx }) => {
  const wallet = ctx.spy(economyState.wallet);
  const selected = ctx.spy(economyState.form.currency);
  if (!wallet) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography className="text-sm font-semibold">
          {translate["panel.wallet"]()}
        </Typography>
        <Typography className="text-xs text-neutral-400">
          {translate["panel.player-2"]()}<span className="text-neutral-50 font-semibold">
            {wallet.nickname}
          </span>
        </Typography>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {CURRENCIES.map((currency) => {
          const isSelected = selected === currency;

          return (
            <button
              key={currency}
              type="button"
              data-state={isSelected}
              onClick={() => economyState.form.currency(ctx, currency)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border p-3 text-left duration-150",
                isSelected
                  ? "border-green-700 bg-green-500/10"
                  : "border-neutral-800 bg-neutral-800/40 hover:border-neutral-700 hover:bg-neutral-800/70"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={CURRENCY_IMAGE[currency]}
                  width={28}
                  height={28}
                  alt=""
                  draggable={false}
                  className="shrink-0 select-none"
                />
                <div className="flex min-w-0 flex-col">
                  <Typography className="text-xs text-neutral-400">
                    {CURRENCY_LABEL[currency]}
                  </Typography>
                  <Typography className="truncate text-xl font-semibold">
                    {number.format(wallet[currency])}
                  </Typography>
                  {wallet.refundable && (
                    <Typography className="text-[10px] text-neutral-500">
                      {translate["panel.to-refund-2"]()}{number.format(wallet.refundable[currency] ?? 0)}
                    </Typography>
                  )}
                </div>
              </div>
              {isSelected && <Icon name="sprite:check" className="size-4 shrink-0 text-green-500" />}
            </button>
          );
        })}
      </div>
      <Typography className="text-xs text-neutral-500">
        {translate["panel.pick-a-wallet-to-prepare-an-operation-right-away"]()}</Typography>
    </div>
  );
}, "EconomyWallet");

const projectedColor = ({ insufficient, isCredit }: { insufficient: boolean, isCredit: boolean }) => {
  if (insufficient) return "text-red"
  if (isCredit) return "text-green-500"
  return "text-neutral-50"
}

export const AdjustForm = reatomComponent(({ ctx }) => {
  const wallet = ctx.spy(economyState.wallet);
  const canWrite = ctx.spy(currentUserState.perms).includes(PERMISSION.economyWrite);

  if (!wallet || !canWrite) return null;

  const currency = ctx.spy(economyState.form.currency);
  const operation = ctx.spy(economyState.form.operation);
  const amount = ctx.spy(economyState.form.amount);
  const reason = ctx.spy(economyState.form.reason);
  const busy = ctx.spy(economyBusyAtom);
  const error = ctx.spy(economy.adjust.errorAtom);

  const isCredit = operation === "credit";
  const amountValue = Number(amount);
  const currentBalance = wallet[currency];
  const insufficient = !isCredit && Number.isInteger(amountValue) && amountValue > currentBalance;
  const projected = isCredit
    ? currentBalance + (Number.isInteger(amountValue) ? amountValue : 0)
    : currentBalance - (Number.isInteger(amountValue) ? amountValue : 0);
  const valid = Number.isInteger(amountValue)
    && amountValue > 0
    && reason.trim().length >= 3
    && !insufficient;

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <Typography className="text-sm font-semibold">
            {translate["panel.accrual-and-write-off"]()}
          </Typography>
          <Typography color="gray" className="text-xs">
            {translate["panel.changes-apply-immediately-and-go-to-the-operatio"]()}</Typography>
        </div>
        <span className="rounded-lg bg-neutral-800 px-2 py-1 text-[11px] font-medium text-neutral-400">
          {number.format(currentBalance)} {CURRENCY_LABEL[currency].toLowerCase()}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Typography color="gray" className="text-xs">{translate["panel.operation"]()}</Typography>
          <div className="flex items-center gap-1 rounded-xl bg-neutral-800 p-1">
            {OPERATIONS.map((item) => (
              <button
                key={item.value}
                type="button"
                data-state={operation === item.value}
                onClick={() => economyState.form.operation(ctx, item.value)}
                className="flex flex-1 items-center justify-center gap-1.5
                rounded-lg px-3 py-1.5 text-sm font-semibold text-neutral-300
                duration-150 hover:bg-neutral-700 data-[state=true]:bg-neutral-50 data-[state=true]:text-neutral-950"
              >
                <Icon name={item.icon} className="size-4" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <Typography color="gray" className="text-xs">{translate["panel.currency"]()}</Typography>
          <div className="flex items-center gap-1 rounded-xl bg-neutral-800 p-1">
            {CURRENCIES.map((item) => (
              <button
                key={item}
                type="button"
                data-state={currency === item}
                onClick={() => economyState.form.currency(ctx, item)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg
                px-3 py-1.5 text-sm font-semibold text-neutral-300 duration-150
                hover:bg-neutral-700 data-[state=true]:bg-neutral-50
                data-[state=true]:text-neutral-950"
              >
                <img
                  src={CURRENCY_IMAGE[item]}
                  width={18}
                  height={18}
                  alt=""
                  draggable={false}
                  className="select-none"
                />
                {CURRENCY_LABEL[item]}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,10rem)_1fr]">
        <div className="flex flex-col gap-1">
          <Typography color="gray" className="text-xs">{translate["panel.amount"]()}</Typography>
          <Input
            value={amount}
            onChange={(event) => economyState.form.amount(ctx, event.target.value.replace(/\D/g, ""))}
            placeholder="0"
            inputMode="numeric"
            maxLength={10}
            className="h-10 w-full"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Typography color="gray" className="text-xs">
            {translate["panel.reason"]()}
          </Typography>
          <Input
            value={reason}
            onChange={(event) => economyState.form.reason(ctx, event.target.value)}
            placeholder={translate["panel.for-example-event-compensation"]()}
            maxLength={200}
            className="h-10 w-full"
          />
        </div>
      </div>
      <div className="flex flex-col gap-2 rounded-xl border
        border-neutral-800 bg-neutral-800/40 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Typography color="gray" className="text-xs">{translate["panel.balance-after-the-operation"]()}</Typography>
          <span className="text-sm font-semibold text-neutral-400">{number.format(currentBalance)}</span>
          <Icon name="sprite:arrow-right" className="size-4 text-neutral-500" />
          <span
            className={cn("text-base font-semibold", projectedColor({ insufficient, isCredit }))}
          >
            {number.format(projected)}
          </span>
          <Typography color="gray" className="text-xs">{CURRENCY_LABEL[currency].toLowerCase()}</Typography>
        </div>
        <Button
          background={isCredit ? "positive" : "default"}
          variant={isCredit ? "default" : "danger"}
          withSpinner
          isLoading={busy}
          className="h-10 px-4 text-sm font-semibold"
          disabled={!valid || busy}
          onClick={() => economy.adjust(ctx)}
        >
          {isCredit ? translate["panel.accrue"]() : translate["panel.write-off-2"]()}
          {amountValue > 0 ? ` ${number.format(amountValue)}` : ""}
        </Button>
      </div>
      {insufficient && (
        <Typography className="text-xs text-red">
          {translate["panel.insufficient-funds-the-balance-has"]()}{number.format(currentBalance)}&nbsp;
          {CURRENCY_LABEL[currency].toLowerCase()}.
        </Typography>
      )}
      {error && <ErrorBlock title={error.message} />}
      <Typography className="text-xs text-neutral-500">
        {translate["panel.every-edit-is-written-to-the-log-with-an-actor-a"]()}</Typography>
    </SectionWrapper>
  );
}, "EconomyAdjustForm");

const LedgerRow = reatomComponent<{
  item: LedgerItem, canWrite: boolean, onRefund: (item: LedgerItem) => void
}>(({
  ctx, item, canWrite, onRefund
}) => {
  const busy = ctx.spy(economyBusyAtom);
  const refundable = canWrite && item.reason.startsWith("store.purchase:") && item.order_id;

  return (
    <TableRow>
      <TableCell className="whitespace-nowrap">{formatDate(item.created_at)}</TableCell>
      <TableCell>{CURRENCY_LABEL[item.currency] ?? item.currency}</TableCell>
      <TableCell className={item.delta > 0 ? "text-green-500" : "text-red"}>
        {formatAmount(item.delta)}
      </TableCell>
      <TableCell>{number.format(item.balance_after)}</TableCell>
      <TableCell title={item.reason}>{reasonLabel(item.reason)}</TableCell>
      <TableCell className="text-xs text-neutral-400">{item.actor ?? "—"}</TableCell>
      <TableCell className="text-xs text-neutral-400">{item.order_id ?? "—"}</TableCell>
      <TableCell className="text-right">
        {refundable && (
          <Button
            size="small"
            background="default"
            disabled={busy}
            onClick={() => onRefund(item)}
          >
            {translate["panel.revert"]()}
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}, "EconomyLedgerRow");

const RefundInfoRow = ({ label, value, accent, mono }: {
  label: string, value: string, accent?: boolean, mono?: boolean
}) => (
  <div className="flex items-center justify-between gap-3">
    <Typography color="gray" className="text-xs">{label}</Typography>
    <span
      className={cn(
        "truncate text-sm",
        accent ? "font-semibold text-green-500" : "font-medium text-neutral-100",
        mono && "font-mono text-xs"
      )}
    >
      {value}
    </span>
  </div>
)

const RefundDialog = reatomComponent<{ item: LedgerItem | null, onClose: () => void }>(({
  ctx, item, onClose
}) => {
  const reason = ctx.spy(economyState.refundReason);
  const busy = ctx.spy(economy.refund.statusesAtom).isPending;
  const error = ctx.spy(economy.refund.errorAtom);

  if (!item) return null;

  const amount = Math.abs(item.delta);

  const submit = async () => {
    if (!item.order_id) return;

    try {
      await economy.refund(ctx, item.order_id);
      onClose();
    } catch {
      // The model reports the failure through a toast and errorAtom.
    }
  };

  return (
    <Dialog.Root open onOpenChange={({ open }) => { if (!open) onClose(); }}>
      <Portal>
        <Dialog.Backdrop className={dialogVariant.backdrop()} />
        <Dialog.Positioner className={dialogVariant.positioner()}>
          <Dialog.Content className={dialogVariant.content("items-start! justify-start! max-w-lg!")}>
            <div className="flex flex-col gap-1 pr-8 w-full">
              <Dialog.Title className={dialogVariant.title("text-left!")}>
                {translate["panel.order-refund"]()}
              </Dialog.Title>
              <Typography color="gray" className="text-sm">
                {translate["panel.the-funds-go-back-to-the-player-s-wallet-the-act"]()}
              </Typography>
            </div>
            <div className="flex w-full flex-col gap-2 rounded-xl
              border border-neutral-800 bg-neutral-800/40 p-3">
              <RefundInfoRow
                label={translate["panel.player"]()}
                value={item.nickname}
              />
              <RefundInfoRow
                label={translate["panel.order"]()}
                value={item.order_id ?? "—"}
                mono
              />
              <RefundInfoRow
                label={translate["panel.write-off"]()}
                value={`${formatAmount(item.delta)} ${CURRENCY_LABEL[item.currency]}`} />
              <RefundInfoRow
                label={translate["panel.to-refund"]()}
                value={`${number.format(amount)} ${CURRENCY_LABEL[item.currency]}`}
                accent
              />
            </div>
            <div className="flex w-full flex-col gap-1">
              <Typography color="gray" className="text-xs">
                {translate["panel.refund-reason"]()}
              </Typography>
              <Input
                value={reason}
                onChange={(event) => economyState.refundReason(ctx, event.target.value)}
                placeholder={translate["panel.for-example-refund-at-the-player-s-request"]()}
                maxLength={200}
                className="h-10 w-full"
              />
            </div>
            {error && <ErrorBlock title={error.message} />}
            <div className="flex w-full items-center justify-end gap-2">
              <Button background="default" className="h-10 px-4 text-sm" onClick={onClose}>
                {translate["panel.cancel"]()}</Button>
              <Button
                background="white"
                withSpinner
                isLoading={busy}
                className="h-10 px-4 text-sm font-semibold"
                disabled={busy || reason.trim().length < 3}
                onClick={submit}
              >
                {translate["panel.refund-the-funds"]()}</Button>
            </div>
            <DialogClose />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}, "EconomyRefundDialog");

export const LedgerTable = reatomComponent(({ ctx }) => {
  if (!ctx.spy(economyState.wallet)) return null;

  const ledger = ctx.spy(economyState.ledger);
  const meta = ctx.spy(economyState.meta);
  const canWrite = ctx.spy(currentUserState.perms).includes(PERMISSION.economyWrite);
  const loadMore = ctx.spy(economy.loadMore.statusesAtom).isPending;
  const loadMoreError = ctx.spy(economy.loadMore.errorAtom);
  const refundTarget = ctx.spy(economyState.refundTarget);

  const openRefund = (item: LedgerItem) => {
    if (ctx.get(economyState.refundReason).trim().length === 0) {
      economyState.refundReason(ctx, translate["panel.refund-at-the-player-s-request"]());
    }

    economyState.refundTarget(ctx, item);
  };

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography className="text-sm font-semibold">
          {translate["panel.operation-log"]()}
        </Typography>
        <div className="flex items-center gap-2">
          <Button
            background="default"
            className="h-8 w-8 p-0"
            aria-label={translate["panel.refresh"]()}
            title={translate["panel.refresh"]()}
            disabled={ctx.spy(economy.search.statusesAtom).isPending}
            onClick={() => economy.refresh(ctx)}
          >
            <Icon name="sprite:refresh" className={ctx.spy(economy.search.statusesAtom).isPending ? "size-4 animate-spin" : "size-4"} />
          </Button>
        </div>
      </div>
      {ledger.length === 0
        ? <Noop title={translate["panel.no-operations-yet"]()} />
        : (
          <Table>
            <TableCaption>{translate["panel.player-operations"]()}</TableCaption>
            <TableHeader>
              <TableRow className="*:font-semibold *:text-base">
                <TableHead>{translate["panel.date"]()}</TableHead>
                <TableHead>{translate["panel.currency"]()}</TableHead>
                <TableHead>{translate["panel.change"]()}</TableHead>
                <TableHead>{translate["panel.balance"]()}</TableHead>
                <TableHead>{translate["panel.reason"]()}</TableHead>
                <TableHead>{translate["panel.actor"]()}</TableHead>
                <TableHead>{translate["panel.order"]()}</TableHead>
                <TableHead className="text-right">{translate["panel.action"]()}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.map((item) => (
                <LedgerRow
                  key={item.id}
                  item={item}
                  canWrite={canWrite}
                  onRefund={openRefund}
                />
              ))}
            </TableBody>
          </Table>
        )}
      <RefundDialog item={refundTarget} onClose={() => economyState.refundTarget(ctx, null)} />
      {meta?.hasNextPage && (
        <Button
          background="default"
          className="h-8 px-3 text-xs self-center"
          disabled={loadMore}
          onClick={() => economy.loadMore(ctx)}
        >
          {loadMore ? translate["panel.loading"]() : translate["panel.show-more"]()}
        </Button>
      )}
      {loadMoreError && <ErrorBlock title={loadMoreError.message} />}
    </SectionWrapper>
  );
}, "EconomyLedger");


const RATE_CURRENCIES = ["RUB", "BELKOIN", "CHARISM"] as const;

export const RatesSection = reatomComponent(({ ctx }) => {
  const canWrite = ctx.spy(currentUserState.perms).includes(PERMISSION.economyWrite);
  const payload = ctx.spy(economyState.rates);
  const from = ctx.spy(economyState.rateForm.from);
  const to = ctx.spy(economyState.rateForm.to);
  const rate = ctx.spy(economyState.rateForm.rate);
  const spread = ctx.spy(economyState.rateForm.spread);
  const editing = ctx.spy(economyState.rateForm.editing);
  const busy = ctx.spy(economy.addRate.statusesAtom).isPending
    || ctx.spy(economy.deleteRate.statusesAtom).isPending;
  const error = ctx.spy(economy.addRate.errorAtom);

  const valid = Number(rate) > 0 && Number(spread) >= 0 && Number(spread) < 1 && (editing !== null || from !== to);

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <Typography className="text-sm font-semibold">
        {translate["panel.currency-rates"]()}
      </Typography>
      <Typography className="text-xs text-neutral-400">
        {translate["panel.base-the-belkoin-price-in-rubles-other-currencie"]()}
      </Typography>
      {payload && payload.current.length > 0
        ? (
          <Table>
            <TableHeader>
              <TableRow className="*:font-semibold *:text-base">
                <TableHead>{translate["panel.from"]()}</TableHead>
                <TableHead>{translate["panel.in"]()}</TableHead>
                <TableHead>{translate["panel.rate"]()}</TableHead>
                <TableHead>{translate["panel.spread"]()}</TableHead>
                <TableHead className="text-right">
                  {translate["panel.valid-from"]()}
                </TableHead>
                {canWrite &&
                  <TableHead className="text-right">
                    {translate["panel.actions"]()}
                  </TableHead>
                }
              </TableRow>
            </TableHeader>
            <TableBody>
              {payload.current.map((item) => (
                <TableRow key={`${item.from_currency}:${item.to_currency}:${item.effective_from}`}>
                  <TableCell>{item.from_currency}</TableCell>
                  <TableCell>{item.to_currency}</TableCell>
                  <TableCell>{Number(item.rate)}</TableCell>
                  <TableCell>{Math.round(Number(item.spread) * 1000) / 10}%</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatDate(item.effective_from)}
                  </TableCell>
                  {canWrite && (
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="small"
                          background="default"
                          disabled={busy}
                          onClick={() => economy.startEditRate(ctx, item)}
                        >
                          {translate["panel.edit"]()}</Button>
                        <Button
                          size="small"
                          background="default"
                          disabled={busy}
                          onClick={() => economy.confirmDeleteRate(ctx, item)}
                        >
                          {translate["panel.delete"]()}</Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <Noop title={translate["panel.rates-are-not-set-yet"]()} />
      }
      {canWrite && (
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={from}
            disabled={editing !== null}
            onChange={(e) => economyState.rateForm.from(ctx, e.target.value)}
            className="h-8 rounded-lg bg-neutral-800 px-2 text-xs disabled:opacity-50"
          >
            {RATE_CURRENCIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <Typography className="text-xs text-neutral-400">→</Typography>
          <select
            value={to}
            disabled={editing !== null}
            onChange={(e) => economyState.rateForm.to(ctx, e.target.value)}
            className="h-8 rounded-lg bg-neutral-800 px-2 text-xs disabled:opacity-50"
          >
            {RATE_CURRENCIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <Input
            value={rate}
            onChange={(e) => economyState.rateForm.rate(ctx, e.target.value.replace(/[^0-9.]/g, ""))}
            placeholder={translate["panel.rate"]()}
            inputMode="decimal"
            maxLength={12}
            className="h-8 w-28"
          />
          <Input
            value={spread}
            onChange={(e) => economyState.rateForm.spread(ctx, e.target.value.replace(/[^0-9.]/g, ""))}
            placeholder={translate["panel.spread-0-05"]()}
            inputMode="decimal"
            maxLength={6}
            className="h-8 w-28"
          />
          <Button
            background="white"
            className="h-8 px-4 text-xs"
            disabled={!valid || busy}
            onClick={() => economy.addRate(ctx)}
          >
            {editing !== null ? translate["panel.save"]() : translate["panel.add-a-rate"]()}
          </Button>
          {editing !== null && (
            <Button
              size="small"
              background="default"
              disabled={busy}
              onClick={() => economy.cancelEditRate(ctx)}
            >
              {translate["panel.cancel"]()}
            </Button>
          )}
          {error && <ErrorBlock title={error.message} />}
        </div>
      )}
    </SectionWrapper>
  );
}, "EconomyRates");


export const MigrationPanel = reatomComponent(({ ctx }) => {
  const canWrite = ctx.spy(currentUserState.perms).includes(PERMISSION.economyWrite);
  if (!canWrite) return null;

  const batch = ctx.spy(economyState.migration);
  const busy = ctx.spy(economy.migrate.statusesAtom).isPending;

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <Typography className="text-sm font-semibold">
        {translate["panel.balance-migrations"]()}
      </Typography>
      <Typography className="text-xs text-neutral-400">
        {translate["panel.moves-plugin-balances-into-the-wallet-once-a-rep"]()}
      </Typography>
      <div className="flex items-center gap-2">
        <Button
          background="white"
          className="h-8 px-4 text-xs"
          disabled={busy}
          onClick={() => economy.migrate(ctx)}
        >
          {busy ? translate["panel.migrating"]() : translate["panel.start-the-migration"]()}
        </Button>
        {batch && (
          <Typography className="text-xs text-neutral-400">
            {translate["panel.checked"]()}{batch.scanned}
            {translate["panel.transferred"]()}{batch.migrated}
            {translate["panel.skipped"]()}{batch.skipped}
            {batch.nextCursor ? translate["panel.continuation"]() : translate["panel.completed"]()}
          </Typography>
        )}
      </div>
    </SectionWrapper>
  );
}, "EconomyMigration");


export const FakePaymentSection = reatomComponent(({ ctx }) => {
  const canWrite = ctx.spy(currentUserState.perms).includes(PERMISSION.economyWrite);
  if (!canWrite) return null;

  const amount = ctx.spy(economyState.fakeAmount);
  const order = ctx.spy(economyState.fakeOrder);
  const busy = ctx.spy(economy.createFakeInvoice.statusesAtom).isPending;
  const error = ctx.spy(economy.createFakeInvoice.errorAtom);

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <Typography className="text-sm font-semibold">
        {translate["panel.test-payment"]()}
      </Typography>
      <Typography className="text-xs text-neutral-400">
        {translate["panel.creates-an-invoice-of-the-fake-provider-and-open"]()}
      </Typography>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={amount}
          onChange={(e) => economyState.fakeAmount(ctx, e.target.value.replace(/\D/g, ""))}
          placeholder={translate["panel.amount-rub"]()}
          inputMode="numeric"
          maxLength={10}
          className="h-8 w-36"
        />
        <Button
          background="white"
          className="h-8 px-4 text-xs"
          disabled={busy || amount.length === 0}
          onClick={() => economy.createFakeInvoice(ctx)}
        >
          {translate["panel.create-an-invoice"]()}
        </Button>
      </div>
      {error && <ErrorBlock title={error.message} />}
      {order && (
        <div className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>
            {translate["panel.order"]()}{order.orderId}: {order.status}{translate["panel.to-accrue-belkoin"]()}{order.belkoin}
          </span>
          {order.payUrl && (
            <a className="text-neutral-50 underline" href={order.payUrl} target="_blank" rel="noreferrer">
              {translate["panel.open-the-payment-page"]()}
            </a>
          )}
        </div>
      )}
    </SectionWrapper>
  );
}, "EconomyFakePayment");


export const ReconciliationSection = reatomComponent(({ ctx }) => {
  const data = ctx.spy(economyState.reconciliation);
  const report = ctx.spy(economyState.report);
  const checking = ctx.spy(economy.loadReconciliation.statusesAtom).isPending;
  const loadingReport = ctx.spy(economy.loadReport.statusesAtom).isPending;
  const error = ctx.spy(economy.loadReconciliation.errorAtom) ?? ctx.spy(economy.loadReport.errorAtom);

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography className="text-sm font-semibold">{translate["panel.reconciliation-and-report"]()}</Typography>
        <div className="flex items-center gap-2">
          <Button
            background="default"
            className="h-8 px-3 text-xs"
            disabled={checking}
            onClick={() => economy.loadReconciliation(ctx)}
          >
            {checking ? translate["panel.checking"]() : translate["panel.run-the-reconciliation"]()}
          </Button>
          <Button
            background="default"
            className="h-8 px-3 text-xs"
            disabled={loadingReport}
            onClick={() => economy.loadReport(ctx)}
          >
            {loadingReport ? translate["panel.loading"]() : translate["panel.7-day-report"]()}
          </Button>
        </div>
      </div>
      {error && <ErrorBlock title={error.message} />}
      {data && (
        <div className="flex flex-col gap-2">
          <Typography className="text-xs text-neutral-400">
            {translate["panel.checked"]()}
            {data.balances.checked}{translate["panel.discrepancies"]()}{data.balances.mismatchCount}
            {translate["panel.lots-do-not-match"]()}{data.balances.lotMismatch}
            {translate["panel.awaiting-the-projection"]()}{data.balances.pendingProjection}
            {translate["panel.without-the-plugin-line"]()}{data.balances.missingPlugin}
            {translate["panel.queue"]()}{data.jobs.pending}&nbsp;
            {translate["panel.pending"]()}{data.jobs.failed}&nbsp;
            {translate["panel.with-an-error"]()}{data.jobs.stuck}&nbsp;
            {translate["panel.stuck"]()}
          </Typography>
          {data.balances.mismatches.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow className="*:font-semibold *:text-base">
                  <TableHead>{translate["panel.player"]()}</TableHead>
                  <TableHead>{translate["panel.currency"]()}</TableHead>
                  <TableHead>Ledger</TableHead>
                  <TableHead>{translate["panel.plugin"]()}</TableHead>
                  <TableHead className="text-right">{translate["panel.difference"]()}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.balances.mismatches.map((item) => (
                  <TableRow key={`${item.nickname}:${item.currency}`}>
                    <TableCell>{item.nickname}</TableCell>
                    <TableCell>{item.currency}</TableCell>
                    <TableCell>{number.format(item.wallet)}</TableCell>
                    <TableCell>{number.format(item.plugin)}</TableCell>
                    <TableCell className="text-right">{formatAmount(item.delta)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {data.jobs.failedSamples.length > 0 && (
            <div className="flex flex-col gap-1 text-xs text-red">
              {data.jobs.failedSamples.map((job) => (
                <span key={`${job.orderId}:${job.kind}`}>
                  {job.kind} {job.orderId}: {job.error ?? "unknown"} ({job.attempts} {translate["panel.attempts"]()}</span>
              ))}
            </div>
          )}
        </div>
      )}
      {report && (
        <div className="flex flex-col gap-2">
          <Typography className="text-xs text-neutral-400">
            {translate["panel.period"]()}{formatDate(report.period.from)} - {formatDate(report.period.to)}
            {translate["panel.orders"]()}{report.payments.created}
            {translate["panel.paid"]()}{report.payments.succeeded}
            {translate["panel.refunded"]()}{report.payments.refunded}
            {translate["panel.conversion"]()}{(report.payments.conversion * 100).toFixed(1)}
            {translate["panel.payers"]()}{report.payments.uniquePayers}
            {translate["panel.issued-belkoin"]()}{number.format(report.payments.belkoinIssued)}
            {translate["panel.top-5-holders"]()}{(report.whales.topShare * 100).toFixed(1)}
            {translate["panel.of"]()}{number.format(report.whales.totalBelkoin)} BELKOIN.
          </Typography>
          {(Object.entries(report.payments.revenueMinor).length > 0 || Object.entries(report.payments.refundedMinor).length > 0) && (
            <Typography className="text-xs text-neutral-400">
              {translate["panel.revenue"]()}{Object.entries(report.payments.revenueMinor)
                .map(([currency, amount]) => `${formatMinor(amount, currency)} ${currency}`)
                .join(", ") || "0"}{translate["panel.refunds"]()}{Object.entries(report.payments.refundedMinor)
                  .map(([currency, amount]) => `${formatMinor(amount, currency)} ${currency}`)
                  .join(", ") || "0"}.
              Net: {Object.entries(report.payments.netRevenueMinor)
                .map(([currency, amount]) => `${formatMinor(amount, currency)} ${currency}`)
                .join(", ") || "0"}.
              {!report.payments.providerRefundsImplemented && translate["panel.provider-refunds-are-not-implemented-yet"]()}
            </Typography>
          )}
          {report.flows.rows.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow className="*:font-semibold *:text-base">
                  <TableHead>{translate["panel.currency"]()}</TableHead>
                  <TableHead>{translate["panel.reason"]()}</TableHead>
                  <TableHead>{translate["panel.income"]()}</TableHead>
                  <TableHead>{translate["panel.expense"]()}</TableHead>
                  <TableHead>{translate["panel.total-3"]()}</TableHead>
                  <TableHead className="text-right">
                    {translate["panel.operations"]()}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.flows.rows.slice(0, 15).map((row) => (
                  <TableRow key={`${row.currency}:${row.reason}`}>
                    <TableCell>{row.currency}</TableCell>
                    <TableCell title={row.reason}>{reasonLabel(row.reason)}</TableCell>
                    <TableCell className="text-green-500">{number.format(row.inflow)}</TableCell>
                    <TableCell className="text-red">{number.format(row.outflow)}</TableCell>
                    <TableCell>{formatAmount(row.net)}</TableCell>
                    <TableCell className="text-right">{number.format(row.operations)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      )}
    </SectionWrapper>
  );
}, "EconomyReconciliation");


const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: translate["panel.pending-2"](),
  succeeded: translate["panel.paid-2"](),
  failed: translate["panel.error"](),
  expired: translate["panel.expired"](),
  refunded: translate["panel.refund"](),
};

const ORDER_STATUS_STYLE: Record<string, string> = {
  pending: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  succeeded: "border-green-500/20 bg-green-500/10 text-green-400",
  failed: "border-red/20 bg-red/10 text-red",
  expired: "border-neutral-600/30 bg-neutral-600/10 text-neutral-400",
  refunded: "border-violet-500/20 bg-violet-500/10 text-violet-300",
};

const ORDER_STATUSES: { label: string, value: Nullable<string> }[] = [
  { label: translate["panel.all"](), value: null },
  { label: translate["panel.pending-3"](), value: "pending" },
  { label: translate["panel.paid-3"](), value: "succeeded" },
  { label: translate["panel.refunds-2"](), value: "refunded" },
  { label: translate["panel.errors"](), value: "failed" },
  { label: translate["panel.expired-2"](), value: "expired" },
];

const ORDER_PROVIDERS = [
  { label: translate["panel.all-providers"](), value: "" },
  { label: "Fake", value: "fake" },
  { label: "SBP", value: "sbp" },
];

const FILTER_CONTROL_CLASS = `h-8 rounded-lg border border-neutral-800
  bg-neutral-900 px-2 text-xs text-neutral-200 outline-none focus:ring-1 focus:ring-green-500`;

const OrderActionsDialog = reatomComponent(({ ctx }) => {
  const order = ctx.spy(economyState.orderActions)
  const chargebackBusy = ctx.spy(economy.chargeback.statusesAtom).isPending
  const refundBusy = ctx.spy(economy.refundOrder.statusesAtom).isPending

  if (!order) return null

  const close = () => economyState.orderActions(ctx, null)

  return (
    <Dialog.Root open onOpenChange={({ open }) => { if (!open) close() }}>
      <Portal>
        <Dialog.Backdrop className={dialogVariant.backdrop()} />
        <Dialog.Positioner className={dialogVariant.positioner()}>
          <Dialog.Content className={dialogVariant.content("items-start! justify-start! max-w-lg!")}>
            <div className="flex flex-col gap-1 pr-8 w-full">
              <Dialog.Title className={dialogVariant.title("text-left!")}>
                {translate["panel.order"]()}: {order.orderId}
              </Dialog.Title>
              <Typography color="gray" className="text-sm">
                {order.nickname} · {order.provider} · {formatMinor(order.amountMinor, order.currency)} {order.currency}
              </Typography>
            </div>
            <div className="flex w-full flex-col gap-2 rounded-xl border border-neutral-800 bg-neutral-800/40 p-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-neutral-400">{translate["panel.status"]()}</span>
                <span className="font-semibold text-neutral-50">
                  {ORDER_STATUS_LABEL[order.status] ?? order.status}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-neutral-400">{translate["payments.admin.orders.refund"]()}</span>
                {order.refundStatus && order.refundStatus !== "none"
                  ? <RefundStatusBadge status={order.refundStatus} />
                  : <span className="text-neutral-500">—</span>}
              </div>
              <label className="flex flex-col gap-1 text-xs text-neutral-400">
                {translate["payments.admin.orders.chargeback"]()}
                <select
                  value={order.chargebackStatus ?? "none"}
                  disabled={chargebackBusy}
                  onChange={(event) => {
                    economy.chargeback(ctx, {
                      orderId: order.orderId,
                      status: event.target.value as ChargebackStatus,
                    })
                    close()
                  }}
                  className={FILTER_CONTROL_CLASS}
                  aria-label={translate["payments.admin.orders.chargeback-label"]({ id: order.orderId })}
                >
                  {CHARGEBACK_STATUSES.map((status) => (
                    <option key={status} value={status}>{chargebackStatusLabel(status)}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex w-full items-center justify-end gap-2">
              {order.status === "succeeded" && (
                <Button
                  background="white"
                  withSpinner
                  isLoading={refundBusy}
                  disabled={refundBusy || chargebackBusy}
                  onClick={() => {
                    close()
                    economy.confirmRefundOrder(ctx, order)
                  }}
                >
                  {translate["payments.admin.orders.refund"]()}
                </Button>
              )}
              <Button background="default" onClick={close}>
                {translate["panel.cancel"]()}
              </Button>
            </div>
            <DialogClose />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}, "EconomyOrderActionsDialog")

export const OrdersSection = reatomComponent(({ ctx }) => {
  const orders = ctx.spy(economyState.orders);
  const meta = ctx.spy(economyState.ordersMeta);
  const nickname = ctx.spy(economyState.ordersFilter.nickname);
  const appliedNickname = ctx.spy(economyState.ordersFilter.appliedNickname);
  const status = ctx.spy(economyState.ordersFilter.status);
  const provider = ctx.spy(economyState.ordersFilter.provider);
  const sort = ctx.spy(economyState.ordersFilter.sort);
  const order = ctx.spy(economyState.ordersFilter.order);
  const loading = ctx.spy(economy.loadOrders.statusesAtom).isPending;
  const loadingMore = ctx.spy(economy.loadMoreOrders.statusesAtom).isPending;
  const error = ctx.spy(economy.loadOrders.errorAtom) ?? ctx.spy(economy.refundOrder.errorAtom);

  const hasFilters = Boolean(
    nickname !== appliedNickname
    || appliedNickname
    || status
    || provider
    || sort !== "date"
    || order !== "desc",
  );
  const statusLabel = ORDER_STATUSES.find((item) => item.value === status)?.label ?? status;
  const providerLabel = ORDER_PROVIDERS.find((item) => item.value === provider)?.label ?? provider;

  const setStatus = (value: string) => {
    economyState.ordersFilter.status(ctx, value || null);
    economy.loadOrders(ctx);
  };
  const setProvider = (value: string) => {
    economyState.ordersFilter.provider(ctx, value || null);
    economy.loadOrders(ctx);
  };
  const applySort = (value: "date" | "amount") => {
    if (sort === value) {
      economyState.ordersFilter.order(ctx, order === "desc" ? "asc" : "desc");
    } else {
      economyState.ordersFilter.sort(ctx, value);
      economyState.ordersFilter.order(ctx, "desc");
    }
    economy.loadOrders(ctx);
  };
  const toggleOrder = () => {
    economyState.ordersFilter.order(ctx, order === "desc" ? "asc" : "desc");
    economy.loadOrders(ctx);
  };

  return (
    <SectionWrapper className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <Input
              value={nickname}
              onChange={(e) => economyState.ordersFilter.nickname(ctx, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") economy.applyOrdersNickname(ctx);
              }}
              placeholder={translate["panel.nickname"]()}
              maxLength={32}
              className="h-8 w-44"
            />
            <Button
              background="default"
              className="h-8 px-3 text-xs"
              disabled={loading}
              onClick={() => economy.applyOrdersNickname(ctx)}
            >
              {loading ? translate["panel.loading"]() : translate["panel.search"]()}
            </Button>
          </div>
          <select
            value={status ?? ""}
            onChange={(event) => setStatus(event.target.value)}
            className={FILTER_CONTROL_CLASS}
            aria-label={translate["panel.filter-by-status"]()}
          >
            {ORDER_STATUSES.map((item) => (
              <option key={item.label} value={item.value ?? ""}>{item.label}</option>
            ))}
          </select>
          <select
            value={provider ?? ""}
            onChange={(event) => setProvider(event.target.value)}
            className={FILTER_CONTROL_CLASS}
            aria-label={translate["panel.filter-by-provider"]()}
          >
            {ORDER_PROVIDERS.map((item) => (
              <option key={item.label} value={item.value}>{item.label}</option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(event) => applySort(event.target.value as "date" | "amount")}
            className={FILTER_CONTROL_CLASS}
            aria-label={translate["panel.sorting"]()}
          >
            <option value="date">{translate["panel.by-date"]()}</option>
            <option value="amount">{translate["panel.by-amount"]()}</option>
          </select>
          <Button
            background="default"
            className="h-8 px-3 text-xs"
            onClick={toggleOrder}
            title={order === "desc" ? translate["panel.descending-2"]() : translate["panel.ascending-2"]()}
          >
            {order === "desc" ? translate["panel.descending"]() : translate["panel.ascending"]()}
          </Button>
          <Button
            background="default"
            className="h-8 px-3 text-xs"
            disabled={!hasFilters || loading}
            onClick={() => economy.resetOrdersFilters(ctx)}
          >
            {translate["panel.reset"]()}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
          <span>{translate["panel.shown"]()}{orders.length}{meta?.hasNextPage ? "+" : ""}</span>
          {appliedNickname && (
            <span className="rounded-sm bg-neutral-800 px-1.5 py-0.5">{translate["panel.player-2"]()}{appliedNickname}</span>
          )}
          {status && (
            <span className="rounded-sm bg-neutral-800 px-1.5 py-0.5">{translate["panel.status-2"]()}{statusLabel}</span>
          )}
          {provider && (
            <span className="rounded-sm bg-neutral-800 px-1.5 py-0.5">{translate["panel.provider-2"]()}{providerLabel}</span>
          )}
        </div>
      </div>
      {error && <ErrorBlock title={error.message} />}
      {orders.length === 0 ? (
        <div className="flex flex-col items-center gap-2">
          <Noop title={loading ? translate["panel.loading"]() : translate["panel.no-orders"]()} />
          {hasFilters && (
            <Button
              background="default"
              className="h-8 px-3 text-xs"
              onClick={() => economy.resetOrdersFilters(ctx)}
            >
              {translate["panel.reset-the-filters"]()}
            </Button>
          )}
        </div>
      ) : (
        <Table className={loading ? "opacity-60" : undefined}>
          <TableHeader>
            <TableRow className="*:font-semibold *:text-base">
              <TableHead>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 hover:text-neutral-50"
                  onClick={() => applySort("date")}
                >
                  {translate["panel.date"]()}{sortArrow(sort === "date", order)}
                </button>
              </TableHead>
              <TableHead>{translate["panel.order"]()}</TableHead>
              <TableHead>{translate["panel.player"]()}</TableHead>
              <TableHead>{translate["panel.provider"]()}</TableHead>
              <TableHead>{translate["panel.status"]()}</TableHead>
              <TableHead>{translate["payments.admin.orders.refund"]()}</TableHead>
              <TableHead>{translate["payments.admin.orders.chargeback"]()}</TableHead>
              <TableHead>{translate["panel.amount"]()}</TableHead>
              <TableHead>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 hover:text-neutral-50"
                  onClick={() => applySort("amount")}
                >
                  BELKOIN {sortArrow(sort === "amount", order)}
                </button>
              </TableHead>
              <TableHead className="text-right">{translate["panel.action"]()}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.orderId}>
                <TableCell className="whitespace-nowrap">{formatDate(order.createdAt)}</TableCell>
                <TableCell className="text-xs text-neutral-400">{order.orderId}</TableCell>
                <TableCell>{order.nickname}</TableCell>
                <TableCell>{order.provider}</TableCell>
                <TableCell>
                  <span className={cn(
                    "rounded-sm border px-2 py-0.5 text-xs",
                    ORDER_STATUS_STYLE[order.status] ?? "border-neutral-700 bg-neutral-800 text-neutral-300",
                  )}>
                    {ORDER_STATUS_LABEL[order.status] ?? order.status}
                  </span>
                </TableCell>
                <TableCell>
                  {order.refundStatus && order.refundStatus !== "none"
                    ? <RefundStatusBadge status={order.refundStatus} />
                    : <span className="text-xs text-neutral-500">—</span>}
                </TableCell>
                <TableCell>
                  {order.chargebackStatus && order.chargebackStatus !== "none"
                    ? (
                      <span className="rounded-sm border border-neutral-700 bg-neutral-800 px-2 py-0.5 text-xs text-neutral-300">
                        {chargebackStatusLabel(order.chargebackStatus)}
                      </span>
                    )
                    : <span className="text-xs text-neutral-500">—</span>}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatMinor(order.amountMinor, order.currency)} {order.currency}
                </TableCell>
                <TableCell>{number.format(order.belkoin)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    size="small"
                    background="default"
                    onClick={() => economyState.orderActions(ctx, order)}
                  >
                    {translate["panel.edit"]()}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {meta?.hasNextPage && (
        <Button
          background="default"
          className="h-8 px-3 text-xs self-center"
          disabled={loadingMore}
          onClick={() => economy.loadMoreOrders(ctx)}
        >
          {loadingMore ? translate["panel.loading"]() : translate["panel.show-more"]()}
        </Button>
      )}
      <OrderActionsDialog />
    </SectionWrapper>
  );
}, "EconomyOrders");


type EconomyTab = "player" | "rates" | "reconciliation"

const ECONOMY_TABS = [
  { value: "player" as const, title: translate["panel.player"]() },
  { value: "rates" as const, title: translate["panel.rates"]() },
  { value: "reconciliation" as const, title: translate["panel.reconciliation"]() },
]

const PlayerTab = reatomComponent(({ ctx }) => {
  const loading = ctx.spy(economy.search.statusesAtom).isPending;
  const wallet = ctx.spy(economyState.wallet);

  return (
    <>
      <SearchBar />
      {loading && !wallet && <PageLoader />}
      {!wallet && !loading && (
        <Noop title={translate["panel.find-a-player-to-see-the-wallet-and-the-log"]()} />
      )}
      {wallet && (
        <>
          <SectionWrapper className="flex flex-col gap-2">
            <WalletBalances />
          </SectionWrapper>
          <AdjustForm />
          <LedgerTable />
        </>
      )}
    </>
  );
}, "EconomyPlayerTab")

const ECONOMY_SECTIONS: Record<EconomyTab, TabSection> = {
  player: { bare: true, render: () => <PlayerTab /> },
  rates: { bare: true, render: () => <RatesSection /> },
  reconciliation: {
    bare: true,
    render: () => (
      <>
        <ReconciliationSection />
        <MigrationPanel />
      </>
    ),
  },
}

const economyPanel = createTabbedPanel<EconomyTab>({
  name: "economyTab",
  tabs: ECONOMY_TABS,
  fallback: "player",
  manifestKey: "economy",
  sections: ECONOMY_SECTIONS,
  className: "min-w-0",
  onMount: (ctx) => economy.loadRates(ctx),
})

export const EconomyPanel = economyPanel.Panel
