import {
  atom, reatomAsync,
  withAssign, withErrorAtom, withStatusesAtom
} from "@reatom/framework";
import { client } from "@/shared/lib/client-wrapper";
import { logError } from "@/shared/lib/log";

export const forgotRecoveryState = atom(null, "forgotRecoveryState").pipe(
  withAssign((_, name) => ({
    done: atom(false, `${name}.done`),
  }))
);

export const forgotRecovery = reatomAsync(async (ctx, body: {
  nickname: string; phrase: string; newPass: string; token?: string
}) => {
  return await ctx.schedule(() => client.post("/auth/recover", {
    headers: body.token ? { "x-cap-token": body.token } : undefined,
    json: {
      nickname: body.nickname,
      phrase: body.phrase,
      newPass: body.newPass,
    },
  }));
}, {
  name: "forgotRecovery",
  onFulfill: (ctx) => forgotRecoveryState.done(ctx, true),
  onReject: (_, error) => logError(error),
}).pipe(
  withStatusesAtom(),
  withErrorAtom()
);
