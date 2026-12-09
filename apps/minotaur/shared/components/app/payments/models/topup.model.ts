import {
  action, atom, reatomAsync, sleep, withAbort, withAssign, withErrorAtom,
  withStatusesAtom,
} from "@reatom/framework"
import { client } from "@/shared/lib/client-wrapper"
import { translate } from "@/shared/locales/helpers"
import { toast } from "sonner"

export type AgeBand = "<14" | "14-17" | "18+"

export type AccountLegal = ExtractApiData<"getAccountLegal">["data"]
export type PaymentOffer = NonNullable<ExtractApiData<"getPaymentsOffersCurrent">["data"]>
export type PaymentProvider = ExtractApiData<"getPaymentsProviders">["data"][number]
export type PaymentOrder = ExtractApiData<"getPaymentsOrders">["data"][number]
export type PaymentQuote = ExtractApiData<"getPaymentsQuote">["data"]

export type TopupGate =
  | "loading"
  | "age"
  | "blocked"
  | "consent"
  | "limit"
  | "offer"
  | "ready"

const PRESET_AMOUNTS = [100, 300, 500, 1000, 2000] as const
const MIN_AMOUNT_RUB = 100
const MAX_AMOUNT_RUB = 15000

export { PRESET_AMOUNTS, MIN_AMOUNT_RUB, MAX_AMOUNT_RUB }

export const topupState = atom(null, "topupState").pipe(
  withAssign((_, name) => ({
    legal: atom<AccountLegal | null>(null, `${name}.legal`),
    offer: atom<PaymentOffer | null>(null, `${name}.offer`),
    providers: atom<PaymentProvider[]>([], `${name}.providers`),
    orders: atom<PaymentOrder[]>([], `${name}.orders`),
    quote: atom<PaymentQuote | null>(null, `${name}.quote`),
    amount: atom("500", `${name}.amount`),
    contactType: atom<"email" | "phone">("email", `${name}.contactType`),
    contact: atom("", `${name}.contact`),
    provider: atom("", `${name}.provider`),
    offerAccepted: atom(false, `${name}.offerAccepted`),
    ageBand: atom<AgeBand | null>(null, `${name}.ageBand`),
    lastOrder: atom<PaymentOrder | null>(null, `${name}.lastOrder`),
  })),
)

const hasLimit = (value: number | null | undefined) =>
  value !== null && value !== undefined && value > 0

const amountMinorOf = (amount: string) => {
  const value = Number(amount)
  return Number.isFinite(value) ? Math.round(value * 100) : 0
}

/**
 * `fake` is the backend test provider. It is never offered to players; the
 * public flow shows "payments coming soon" until a real provider is configured.
 */
const isUserFacingProvider = (provider: PaymentProvider) => provider.name !== "fake"

export const topupProvidersAtom = atom((ctx) => {
  const providers = ctx.spy(topupState.providers).filter(isUserFacingProvider)
  return providers
}, "topupProviders")

export const topupConfiguredProvidersAtom = atom((ctx) =>
  ctx.spy(topupProvidersAtom).filter((provider) => provider.configured), "topupConfiguredProviders")

export const topupGateAtom = atom((ctx): TopupGate => {
  const legal = ctx.spy(topupState.legal)
  if (!legal) return "loading"

  if (!legal.ageBand) return "age"
  if (legal.purchasesBlocked) return "blocked"

  const isMinor = legal.ageBand !== "18+"

  if (isMinor && !legal.consentActive) return "consent"
  if (isMinor && !(hasLimit(legal.dailyLimitMinor) && hasLimit(legal.monthlyLimitMinor))) {
    return "limit"
  }

  if (!ctx.spy(topupState.offer)) return "offer"

  return "ready"
}, "topupGate")

export const topupBootLoadingAtom = atom((ctx) => {
  if (ctx.spy(topupState.legal)) return false

  return ctx.spy(topup.loadLegal.statusesAtom).isFirstPending
    || ctx.spy(topup.loadOffer.statusesAtom).isFirstPending
    || ctx.spy(topup.loadProviders.statusesAtom).isFirstPending
}, "topupBootLoading")

export const topupBootErrorAtom = atom((ctx) =>
  ctx.spy(topup.loadLegal.errorAtom)
  ?? ctx.spy(topup.loadOffer.errorAtom)
  ?? ctx.spy(topup.loadProviders.errorAtom), "topupBootError")

export const topupValidationAtom = atom((ctx) => {
  const amount = ctx.spy(topupState.amount)
  const amountValue = Number(amount)
  const amountMinor = amountMinorOf(amount)

  const amountError = amount.length === 0
    ? null
    : amountValue < MIN_AMOUNT_RUB
      ? translate["payments.topup.amount.min"]()
      : amountValue > MAX_AMOUNT_RUB
        ? translate["payments.topup.amount.max"]()
        : null

  const contact = ctx.spy(topupState.contact).trim()
  const contactType = ctx.spy(topupState.contactType)
  const contactValid = contactType === "email"
    ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
    : contact.replace(/\D/g, "").length >= 10

  const providerName = ctx.spy(topupState.provider)
  const provider = ctx.spy(topupProvidersAtom).find((item) => item.name === providerName)
  const configured = ctx.spy(topupConfiguredProvidersAtom)
  const providerError = configured.length > 0 && !provider?.configured
    ? translate["payments.topup.provider.not-configured"]()
    : null

  const offer = ctx.spy(topupState.offer)
  const offerAccepted = ctx.spy(topupState.offerAccepted)
  const gate = ctx.spy(topupGateAtom)
  const amountValid = amount.length > 0
    && amountValue >= MIN_AMOUNT_RUB
    && amountValue <= MAX_AMOUNT_RUB

  return {
    amountMinor,
    amountError,
    contactError: contact.length > 0 && !contactValid
      ? translate["payments.topup.contact.invalid"]()
      : null,
    contactValid,
    providerError,
    canSubmit: gate === "ready"
      && amountValid
      && contactValid
      && Boolean(provider?.configured)
      && Boolean(offer)
      && offerAccepted,
  }
}, "topupValidation")

const ERROR_MESSAGES: Record<string, () => string> = {
  AGE_BAND_REQUIRED: () => translate["payments.topup.errors.age-band-required"](),
  PARENTAL_CONSENT_REQUIRED: () => translate["payments.topup.errors.parental-consent-required"](),
  PURCHASES_BLOCKED: () => translate["payments.topup.errors.purchases-blocked"](),
  PURCHASE_LIMIT_EXCEEDED: () => translate["payments.topup.errors.purchase-limit-exceeded"](),
  OFFER_NOT_FOUND: () => translate["payments.topup.errors.offer-not-found"](),
  OFFER_NOT_ACCEPTED: () => translate["payments.topup.errors.offer-not-accepted"](),
  RECEIPT_CONTACT_REQUIRED: () => translate["payments.topup.errors.receipt-contact-required"](),
  PROVIDER_NOT_CONFIGURED: () => translate["payments.topup.errors.provider-not-configured"](),
  PROVIDER_DISABLED: () => translate["payments.topup.errors.provider-disabled"](),
  AMOUNT_TOO_SMALL: () => translate["payments.topup.errors.amount-too-small"](),
  RATE_NOT_FOUND: () => translate["payments.topup.errors.rate-not-found"](),
}

export function paymentErrorMessage(message?: string | null) {
  if (!message) return translate["payments.topup.errors.unknown"]()

  const mapped = ERROR_MESSAGES[message.trim()]
  if (mapped) return mapped()

  if (/[а-яА-ЯёЁ]/.test(message)) return message

  return translate["payments.topup.errors.unknown"]()
}

export const topup = atom(null, "topup").pipe(
  withAssign((_, name) => ({
    init: action((ctx) => {
      topupState.contact(ctx, "")
      topupState.offerAccepted(ctx, false)
      topupState.lastOrder(ctx, null)

      topup.loadLegal(ctx)
      topup.loadOffer(ctx)
      topup.loadProviders(ctx)
      topup.loadOrders(ctx)
      topup.loadQuote(ctx)
    }, `${name}.init`),
    loadLegal: reatomAsync(async (ctx) =>
      await ctx.schedule(() => client.get("/account/legal", { signal: ctx.controller.signal })), {
      name: `${name}.loadLegal`,
      onFulfill: (ctx, legal) => {
        topupState.legal(ctx, legal)
        topupState.ageBand(ctx, legal.ageBand as AgeBand | null)
      },
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
      withAbort(),
    ),
    loadOffer: reatomAsync(async (ctx) =>
      await ctx.schedule(() => client.get("/payments/offers/current", {
        signal: ctx.controller.signal,
      })), {
      name: `${name}.loadOffer`,
      onFulfill: (ctx, offer) => topupState.offer(ctx, offer),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
      withAbort(),
    ),
    loadProviders: reatomAsync(async (ctx) =>
      await ctx.schedule(() => client.get("/payments/providers", {
        signal: ctx.controller.signal,
      })), {
      name: `${name}.loadProviders`,
      onFulfill: (ctx, providers) => {
        topupState.providers(ctx, providers)

        const configured = providers.filter(isUserFacingProvider).filter((item) => item.configured)
        const current = ctx.get(topupState.provider)
        if (!current || !configured.some((item) => item.name === current)) {
          topupState.provider(ctx, configured[0]?.name ?? "")
        }
      },
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
      withAbort(),
    ),
    loadOrders: reatomAsync(async (ctx) =>
      await ctx.schedule(() => client.get("/payments/orders", {
        signal: ctx.controller.signal,
      })), {
      name: `${name}.loadOrders`,
      onFulfill: (ctx, orders) => topupState.orders(ctx, orders),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
      withAbort(),
    ),
    loadQuote: reatomAsync(async (ctx) => {
      const amount = ctx.get(topupState.amount)
      const amountMinor = amountMinorOf(amount)
      const amountValue = Number(amount)

      if (amountMinor <= 0
        || amountValue < MIN_AMOUNT_RUB
        || amountValue > MAX_AMOUNT_RUB) {
        return null
      }

      await ctx.schedule(() => sleep(250))
      return await client.get("/payments/quote", {
        params: { query: { amountMinor, currency: "RUB" } },
        signal: ctx.controller.signal,
      })
    }, {
      name: `${name}.loadQuote`,
      onFulfill: (ctx, quote) => topupState.quote(ctx, quote),
      onReject: (ctx, error) => {
        if (error instanceof Error && error.name === "AbortError") return
        topupState.quote(ctx, null)
      },
    }).pipe(
      withStatusesAtom(),
      withAbort(),
    ),
    setAmount: action((ctx, amount: string) => {
      topupState.amount(ctx, amount.replace(/\D/g, "").slice(0, 6))
      topup.loadQuote(ctx)
    }, `${name}.setAmount`),
    setAgeBand: action((ctx, ageBand: AgeBand) => {
      topupState.ageBand(ctx, ageBand)
    }, `${name}.setAgeBand`),
    saveAgeBand: reatomAsync(async (ctx) => {
      const ageBand = ctx.get(topupState.ageBand)
      if (!ageBand) return null

      return await ctx.schedule(() => client.put("/account/legal/age-band", {
        json: { ageBand },
        signal: ctx.controller.signal,
      }))
    }, {
      name: `${name}.saveAgeBand`,
      onFulfill: (ctx, legal) => {
        if (!legal) return

        topupState.legal(ctx, legal)
        topupState.ageBand(ctx, legal.ageBand as AgeBand | null)
        toast.success(translate["payments.admin.saved"]())
      },
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
    submit: reatomAsync(async (ctx) => {
      const validation = ctx.get(topupValidationAtom)
      const offer = ctx.get(topupState.offer)
      if (!validation.canSubmit || !offer) return null

      const contact = ctx.get(topupState.contact).trim()
      const provider = ctx.get(topupState.provider)
      type InvoiceBody = ExtractApiBody<"postPaymentsInvoice">["content"]["application/json"]
      const body: InvoiceBody = {
        provider: provider as InvoiceBody["provider"],
        amountMinor: validation.amountMinor,
        currency: "RUB",
        offerVersion: offer.version,
        offerAcceptedAt: new Date().toISOString(),
        receiptContact: contact,
        receiptContactType: ctx.get(topupState.contactType),
      }

      return await ctx.schedule(() => client.post("/payments/invoice", {
        json: body,
        signal: ctx.controller.signal,
      }))
    }, {
      name: `${name}.submit`,
      onFulfill: (ctx, order) => {
        if (!order) return

        topupState.lastOrder(ctx, order)
        topupState.offerAccepted(ctx, false)
        topupState.orders(ctx, (orders) => [
          order,
          ...orders.filter((item) => item.orderId !== order.orderId),
        ])
        topup.loadOrders(ctx)

        if (order.payUrl) {
          const payUrl = order.payUrl
          ctx.schedule(() => {
            if (typeof window !== "undefined") window.location.assign(payUrl)
          })
          return
        }

        toast.success(translate["payments.topup.invoice.created"]())
      },
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
  })),
)
