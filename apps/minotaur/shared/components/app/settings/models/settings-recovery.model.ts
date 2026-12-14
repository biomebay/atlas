import {
  atom, reatomAsync,
  withAssign, withErrorAtom, withStatusesAtom
} from "@reatom/framework";
import { client } from "@/shared/lib/client-wrapper";
import { logError } from "@/shared/lib/log";

export type RecoveryStatus = ExtractApiData<"getAccountRecovery">["data"];

export const recoveryState = atom(null, "recoveryState").pipe(
  withAssign((_, name) => ({
    status: atom<RecoveryStatus | null>(null, `${name}.status`),
    words: atom<string[] | null>(null, `${name}.words`),
    twoFactorEnabled: atom(false, `${name}.twoFactorEnabled`),
  }))
);

export const recovery = atom(null, "recovery").pipe(
  withAssign((_, name) => ({
    fetchStatus: reatomAsync(async (ctx) => {
      return await ctx.schedule(async () => {
        const [status, twoFactor] = await Promise.all([
          client.get("/account/recovery/"),
          client.get("/auth/2fa/status").catch(() => ({ enabled: false, backupCodesRemaining: 0 })),
        ]);

        return { status, enabled: Boolean(twoFactor?.enabled) };
      });
    }, {
      name: `${name}.fetchStatus`,
      onFulfill: (ctx, res) => {
        recoveryState.status(ctx, res.status);
        recoveryState.twoFactorEnabled(ctx, res.enabled);
      },
      onReject: (_, err) => logError(err),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom()
    ),
    create: reatomAsync(async (ctx, { password, code }: { password: string; code?: string }) => {
      return await ctx.schedule(() =>
        client.post("/account/recovery/", {
          json: { password, ...(code ? { code } : {}) },
        })
      );
    }, {
      name: `${name}.create`,
      onFulfill: (ctx, res) => {
        recoveryState.words(ctx, res.words);
        recovery.fetchStatus(ctx);
      },
      onReject: (_, err) => logError(err),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom()
    ),
    reset: reatomAsync(async (ctx) => {
      recoveryState.words(ctx, null);
      recovery.fetchStatus(ctx);
    }, `${name}.reset`).pipe(
      withStatusesAtom(),
      withErrorAtom()
    ),
  }))
);
