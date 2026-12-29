import { action, atom } from "@reatom/framework";
import { withAssign, withReset } from "@reatom/framework";
import { withSsr } from "../ssr";
import { invariant } from "@/shared/lib/utils";
import type { PageContextServer } from 'vike/types';
import { redirect } from 'vike/abort';
import { isError } from "@/shared/lib/utils";

type MePayloadBase = ExtractApiData<"getMe">['data'];

export type MePayload = Omit<MePayloadBase, "meta"> & {
  meta: MePayloadBase["meta"] & {
    requires_two_factor?: boolean;
  };
};

export const CURRENT_USER_KEY = 'currentUser' as const

export const currentUserState = atom<MePayload | null>(null, "currentUser").pipe(
  withAssign((target, name) => ({
    perms: atom((ctx) =>
      ctx.spy(target)?.meta.permissions ?? [],
      `${name}.perms`
    ),
    role: atom((ctx) => {
      const role = ctx.spy(target)?.meta.role
      if (!role) return null;

      return {
        id: role.id,
        name: role.name
      }
    }, `${name}.role`),
    requiresTwoFactor: atom((ctx) =>
      ctx.spy(target)?.meta.requires_two_factor === true,
      `${name}.requiresTwoFactor`
    ),
  })
  ),
  withReset(),
  withSsr(CURRENT_USER_KEY)
)
export const currentUser = atom(null, "currentUser").pipe(
  withAssign(() => ({
    getNickname: action((ctx) => {
      const nickname = ctx.get(currentUserState)?.nickname;
      invariant(nickname, "Current user nickname is not defined");
      return nickname;
    }),
    defineCurrentUserError: action((_, pageCtx: PageContextServer, e: unknown) => {
      if (!isError(e)) return;

      const msg = e.message;
      const cb = CURRENT_USER_CALLBACK_MAP[msg as keyof typeof CURRENT_USER_CALLBACK_MAP];

      if (cb) {
        cb(pageCtx)
      } else {
        console.warn("Unexpected error", msg)
      }
    })
  }))
)

export const CURRENT_USER_CALLBACK_MAP: Record<"BANNED", (pageCtx: PageContextServer) => void> = {
  "BANNED": ({ urlParsed: { pathname } }) => {
    if (!pathname.includes('/banned')) {
      throw redirect("/banned");
    }
  }
}
