import { atom, reatomAsync, withAssign, withErrorAtom, withStatusesAtom } from "@reatom/framework";
import { client } from "@/shared/lib/client-wrapper";
import { logError } from "@/shared/lib/log";

export const forgotRecoveryState = atom(null, "forgotRecoveryState").pipe(
  withAssign((_, name) => ({
    done: atom(false, `${name}.done`),
  }))
);

export const forgotRecovery = reatomAsync(async (ctx, body: { nickname: string; phrase: string; newPass: string }) => {
  return await ctx.schedule(() => client.raw.post<"OK">("/auth/recover", { json: body }));
}, {
  name: "forgotRecovery",
  onFulfill: (ctx) => forgotRecoveryState.done(ctx, true),
  onReject: (_, error) => logError(error),
}).pipe(withStatusesAtom(), withErrorAtom());
