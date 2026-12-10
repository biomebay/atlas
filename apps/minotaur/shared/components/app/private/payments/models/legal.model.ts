import {
  action, atom, reatomAsync, sleep, withAbort, withAssign, withErrorAtom,
  withReset, withStatusesAtom,
} from "@reatom/framework"
import { toast } from "sonner"
import { client } from "@/shared/lib/client-wrapper"
import { translate } from "@/shared/locales/helpers"
import { dayjs } from "@/shared/lib/dayjs"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"
import { notifyAboutRestrictRole } from "../../shared/models/actions.model"
import { createOptimisticToggles } from "../../shared/models/factories/optimistic-toggle"

export type AdminLegalPayload = ExtractApiData<"getPrivatedAccountsByNicknameLegal">["data"]
export type AdminLegal = AdminLegalPayload["legal"]
export type AdminConsent = AdminLegalPayload["consents"][number]
export type AdminOffer = ExtractApiData<"getPrivatedPaymentsOffers">["data"][number]
export type AdminProvider = ExtractApiData<"getPrivatedPaymentsProviders">["data"][number]
export type CurrentOffer = NonNullable<ExtractApiData<"getPaymentsOffersCurrent">["data"]>
export type AgeBand = "<18" | "18+"

export const AGE_BANDS: AgeBand[] = ["<18", "18+"]

export type AdminLegalTab = "orders" | "player" | "offers" | "providers"

type PlayerSearchHit = ExtractApiData<"getServerPlayersSearch">["data"]["data"][number]

const fetchLegal = (nickname: string, signal?: AbortSignal) =>
  client.get("/privated/accounts/{nickname}/legal", {
    params: { path: { nickname } },
    signal,
  })

const fetchOffers = (signal?: AbortSignal) =>
  client.get("/privated/payments/offers", { signal })

const fetchCurrentOffer = (signal?: AbortSignal) =>
  client.get("/payments/offers/current", { signal })

const minorToRubInput = (value: number | null | undefined) => {
  if (value === null || value === undefined) return ""

  return String(Math.round(value) / 100)
}

const rubInputToMinor = (value: string) => {
  const normalized = value.trim().replace(",", ".")
  if (normalized.length === 0) return null

  const rub = Number(normalized)
  if (!Number.isFinite(rub) || rub < 0) return null

  return Math.round(rub * 100)
}

export const adminLegalState = atom(null, "adminLegalState").pipe(
  withAssign((_, name) => ({
    target: atom("", `${name}.target`),
    tab: atom<AdminLegalTab>("orders", `${name}.tab`),
    suggestions: atom<PlayerSearchHit[]>([], `${name}.suggestions`),
    legal: atom<AdminLegal | null>(null, `${name}.legal`),
    consents: atom<AdminConsent[]>([], `${name}.consents`),
    ageBand: atom<AgeBand | null>(null, `${name}.ageBand`),
    limits: atom(null, `${name}.limits`).pipe(
      withAssign((_, limits) => ({
        blocked: atom(false, `${limits}.blocked`),
        daily: atom("", `${limits}.daily`),
        monthly: atom("", `${limits}.monthly`),
      })),
    ),
    consent: atom(null, `${name}.consent`).pipe(
      withAssign((_, form) => ({
        version: atom("", `${form}.version`).pipe(withReset()),
        text: atom("", `${form}.text`).pipe(withReset()),
        textHash: atom("", `${form}.textHash`).pipe(withReset()),
        confirmedBy: atom("", `${form}.confirmedBy`).pipe(withReset()),
      })),
    ),
    offers: atom<AdminOffer[]>([], `${name}.offers`),
    currentOffer: atom<CurrentOffer | null>(null, `${name}.currentOffer`),
    offerForm: atom(null, `${name}.offerForm`).pipe(
      withAssign((_, form) => ({
        version: atom("", `${form}.version`).pipe(withReset()),
        text: atom("", `${form}.text`).pipe(withReset()),
        textHash: atom("", `${form}.textHash`).pipe(withReset()),
        textUrl: atom("", `${form}.textUrl`).pipe(withReset()),
        effectiveFrom: atom("", `${form}.effectiveFrom`).pipe(withReset()),
      })),
    ),
    providers: atom<AdminProvider[]>([], `${name}.providers`),
  })),
)

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}

const applyLegalPayload = action((ctx, payload: AdminLegalPayload) => {
  adminLegalState.legal(ctx, payload.legal)
  adminLegalState.consents(ctx, payload.consents)
  adminLegalState.ageBand(ctx, payload.legal.ageBand as AgeBand | null)
  adminLegalState.limits.blocked(ctx, payload.legal.purchasesBlocked)
  adminLegalState.limits.daily(ctx, minorToRubInput(payload.legal.dailyLimitMinor))
  adminLegalState.limits.monthly(ctx, minorToRubInput(payload.legal.monthlyLimitMinor))
}, "adminLegal.applyPayload")

const resetConsentForm = action((ctx) => {
  adminLegalState.consent.version.reset(ctx)
  adminLegalState.consent.text.reset(ctx)
  adminLegalState.consent.textHash.reset(ctx)
  adminLegalState.consent.confirmedBy.reset(ctx)
}, "adminLegal.resetConsentForm")

const resetOfferForm = action((ctx) => {
  adminLegalState.offerForm.version.reset(ctx)
  adminLegalState.offerForm.text.reset(ctx)
  adminLegalState.offerForm.textHash.reset(ctx)
  adminLegalState.offerForm.textUrl.reset(ctx)
  adminLegalState.offerForm.effectiveFrom.reset(ctx)
}, "adminLegal.resetOfferForm")

export const adminLimitsValidAtom = atom((ctx) => {
  const daily = ctx.spy(adminLegalState.limits.daily)
  const monthly = ctx.spy(adminLegalState.limits.monthly)

  return (daily.trim().length === 0 || rubInputToMinor(daily) !== null)
    && (monthly.trim().length === 0 || rubInputToMinor(monthly) !== null)
}, "adminLimitsValid")

export const adminConsentValidAtom = atom((ctx) =>
  ctx.spy(adminLegalState.consent.version).trim().length > 0
  && ctx.spy(adminLegalState.consent.textHash).trim().length > 0
  && ctx.spy(adminLegalState.consent.confirmedBy).trim().length > 0, "adminConsentValid")

export const adminOfferValidAtom = atom((ctx) => {
  const effectiveFrom = ctx.spy(adminLegalState.offerForm.effectiveFrom)

  return ctx.spy(adminLegalState.offerForm.version).trim().length > 0
    && ctx.spy(adminLegalState.offerForm.textHash).trim().length > 0
    && effectiveFrom.length > 0
    && dayjs(effectiveFrom).isValid()
}, "adminOfferValid")

export function adminLegalErrorMessage(message?: string | null) {
  if (!message) return translate["payments.topup.errors.unknown"]()
  if (message === "ACCOUNT_NOT_FOUND") return translate["payments.admin.player.not-found"]()

  return message
}

const providerToggles = createOptimisticToggles<string>("adminLegal.providerToggle")

export const getProviderIsUpdating = (provider: string) => providerToggles.isPending(provider)

export const adminLegal = atom(null, "adminLegal").pipe(
  withAssign((_, name) => ({
    search: reatomAsync(async (ctx, target?: string) => {
      const nickname = target?.trim() || ctx.get(adminLegalState.target).trim()
      if (nickname.length === 0) return null

      return await ctx.schedule(() => fetchLegal(nickname, ctx.controller.signal))
    }, {
      name: `${name}.search`,
      onFulfill: (ctx, payload) => {
        if (!payload) return

        applyLegalPayload(ctx, payload)
        resetConsentForm(ctx)
      },
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
      withAbort(),
    ),
    suggest: reatomAsync(async (ctx, value: string) => {
      const query = value.trim()
      if (query.length < 2) return null

      await ctx.schedule(() => sleep(250))
      return await client.get("/server/players/search", {
        params: { query: { q: query, limit: "6" } },
        signal: ctx.controller.signal,
      })
    }, {
      name: `${name}.suggest`,
      onFulfill: (ctx, page) => {
        adminLegalState.suggestions(ctx, page?.data ?? [])
      },
      onReject: (ctx) => {
        adminLegalState.suggestions(ctx, [])
      },
    }).pipe(
      withAbort(),
      withStatusesAtom(),
    ),
    hashConsentText: reatomAsync(async (ctx) => {
      const text = ctx.get(adminLegalState.consent.text).trim()
      if (!text) return null

      return await sha256Hex(text)
    }, {
      name: `${name}.hashConsentText`,
      onFulfill: (ctx, hash) => {
        if (hash) adminLegalState.consent.textHash(ctx, hash)
      },
    }).pipe(withStatusesAtom()),
    hashOfferText: reatomAsync(async (ctx) => {
      const text = ctx.get(adminLegalState.offerForm.text).trim()
      if (!text) return null

      return await sha256Hex(text)
    }, {
      name: `${name}.hashOfferText`,
      onFulfill: (ctx, hash) => {
        if (hash) adminLegalState.offerForm.textHash(ctx, hash)
      },
    }).pipe(withStatusesAtom()),
    refresh: action((ctx) => {
      const nickname = ctx.get(adminLegalState.legal)?.nickname
      if (nickname) adminLegal.search(ctx, nickname)
    }, `${name}.refresh`),
    saveAgeBand: reatomAsync(async (ctx) => {
      const nickname = ctx.get(adminLegalState.legal)?.nickname
      const ageBand = ctx.get(adminLegalState.ageBand)
      if (!nickname || !ageBand) return null

      await ctx.schedule(() => client.put("/privated/accounts/{nickname}/age-band", {
        params: { path: { nickname } },
        json: { ageBand },
        signal: ctx.controller.signal,
      }))

      return await ctx.schedule(() => fetchLegal(nickname, ctx.controller.signal))
    }, {
      name: `${name}.saveAgeBand`,
      onFulfill: (ctx, payload) => {
        if (!payload) return

        applyLegalPayload(ctx, payload)
        toast.success(translate["payments.admin.saved"]())
      },
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
    saveLimits: reatomAsync(async (ctx) => {
      const nickname = ctx.get(adminLegalState.legal)?.nickname
      if (!nickname) return null

      const dailyLimitMinor = rubInputToMinor(ctx.get(adminLegalState.limits.daily))
      const monthlyLimitMinor = rubInputToMinor(ctx.get(adminLegalState.limits.monthly))

      await ctx.schedule(() => client.put("/privated/accounts/{nickname}/legal", {
        params: { path: { nickname } },
        json: {
          purchasesBlocked: ctx.get(adminLegalState.limits.blocked),
          dailyLimitMinor,
          monthlyLimitMinor,
        },
        signal: ctx.controller.signal,
      }))

      return await ctx.schedule(() => fetchLegal(nickname, ctx.controller.signal))
    }, {
      name: `${name}.saveLimits`,
      onFulfill: (ctx, payload) => {
        if (!payload) return

        applyLegalPayload(ctx, payload)
        toast.success(translate["payments.admin.saved"]())
      },
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
    recordConsent: reatomAsync(async (ctx) => {
      const nickname = ctx.get(adminLegalState.legal)?.nickname
      if (!nickname) return null

      await ctx.schedule(() => client.post("/privated/accounts/{nickname}/parental-consent", {
        params: { path: { nickname } },
        json: {
          version: ctx.get(adminLegalState.consent.version).trim(),
          textHash: ctx.get(adminLegalState.consent.textHash).trim(),
          confirmedBy: ctx.get(adminLegalState.consent.confirmedBy).trim(),
        },
        signal: ctx.controller.signal,
      }))

      return await ctx.schedule(() => fetchLegal(nickname, ctx.controller.signal))
    }, {
      name: `${name}.recordConsent`,
      onFulfill: (ctx, payload) => {
        if (!payload) return

        applyLegalPayload(ctx, payload)
        resetConsentForm(ctx)
        toast.success(translate["payments.admin.saved"]())
      },
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
    revokeConsent: reatomAsync(async (ctx) => {
      const nickname = ctx.get(adminLegalState.legal)?.nickname
      if (!nickname) return null

      await ctx.schedule(() => client.delete("/privated/accounts/{nickname}/parental-consent", {
        params: { path: { nickname } },
        signal: ctx.controller.signal,
      }))

      return await ctx.schedule(() => fetchLegal(nickname, ctx.controller.signal))
    }, {
      name: `${name}.revokeConsent`,
      onFulfill: (ctx, payload) => {
        if (!payload) return

        applyLegalPayload(ctx, payload)
        toast.success(translate["payments.admin.saved"]())
      },
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
    confirmRevokeConsent: action((ctx) => {
      alertDialog.open(ctx, {
        title: translate["payments.admin.consent.revoke-confirm"](),
        confirmLabel: translate["payments.admin.consent.revoke"](),
        withCancel: true,
        onConfirm: () => adminLegal.revokeConsent(ctx),
      })
    }, `${name}.confirmRevokeConsent`),
    loadOffers: reatomAsync(async (ctx) => {
      const [offers, current] = await ctx.schedule(() => Promise.all([
        fetchOffers(ctx.controller.signal),
        fetchCurrentOffer(ctx.controller.signal),
      ]))

      return { offers, current }
    }, {
      name: `${name}.loadOffers`,
      onFulfill: (ctx, payload) => {
        if (!payload) return

        adminLegalState.offers(ctx, payload.offers)
        adminLegalState.currentOffer(ctx, payload.current)

        if (ctx.get(adminLegalState.offerForm.effectiveFrom).length === 0) {
          adminLegalState.offerForm.effectiveFrom(ctx, dayjs().format("YYYY-MM-DDTHH:mm"))
        }
      },
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
    publishOffer: reatomAsync(async (ctx) => {
      const effectiveFrom = dayjs(ctx.get(adminLegalState.offerForm.effectiveFrom))
      if (!effectiveFrom.isValid()) return null

      const textUrl = ctx.get(adminLegalState.offerForm.textUrl).trim()

      await ctx.schedule(() => client.post("/privated/payments/offers", {
        json: {
          version: ctx.get(adminLegalState.offerForm.version).trim(),
          textHash: ctx.get(adminLegalState.offerForm.textHash).trim(),
          textUrl: textUrl.length > 0 ? textUrl : undefined,
          effectiveFrom: effectiveFrom.toISOString(),
        },
        signal: ctx.controller.signal,
      }))

      const [offers, current] = await ctx.schedule(() => Promise.all([
        fetchOffers(ctx.controller.signal),
        fetchCurrentOffer(ctx.controller.signal),
      ]))

      return { offers, current }
    }, {
      name: `${name}.publishOffer`,
      onFulfill: (ctx, payload) => {
        if (!payload) return

        adminLegalState.offers(ctx, payload.offers)
        adminLegalState.currentOffer(ctx, payload.current)
        resetOfferForm(ctx)
        adminLegalState.offerForm.effectiveFrom(ctx, dayjs().format("YYYY-MM-DDTHH:mm"))
        toast.success(translate["payments.admin.saved"]())
      },
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
    loadProviders: reatomAsync(async (ctx) =>
      await ctx.schedule(() => client.get("/privated/payments/providers", {
        signal: ctx.controller.signal,
      })), {
      name: `${name}.loadProviders`,
      onFulfill: (ctx, providers) => adminLegalState.providers(ctx, providers),
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
    ),
    toggleProvider: action((ctx, params: { provider: string, enabled: boolean }) => {
      providerToggles.toggle(ctx, {
        key: params.provider,
        next: params.enabled,
        set: (enabled) => adminLegalState.providers(ctx, (providers) => providers.map((provider) =>
          provider.name === params.provider
            ? { ...provider, enabled }
            : provider)),
        request: (enabled) => client.put("/privated/payments/providers/{provider}", {
          params: { path: { provider: params.provider } },
          json: { enabled },
        }).then(() => params),
        onSuccess: () => toast.success(translate["payments.admin.saved"]()),
        onError: (error) => notifyAboutRestrictRole(error),
      })
    }, `${name}.toggleProvider`),
  })),
)
