import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model";
import { client } from "@/shared/lib/client-wrapper";
import { logError } from "@/shared/lib/log";
import { track } from "@/shared/lib/umami";
import { reatomAsync, withErrorAtom, withStatusesAtom } from "@reatom/framework";
import { action, atom } from "@reatom/framework";
import { withAssign } from "@reatom/framework";
import { translate } from "@/shared/locales/helpers";

export const logout = atom(null, "logout").pipe(
	withAssign((_, name) => ({
		exec: reatomAsync(() => client.post("/auth/invalidate-session"), {
			name: `${name}.exec`,
			onFulfill: (ctx) => {
				track("auth:logout")
				ctx.schedule(() => window.location.reload())
			},
			onReject: (_, e) => logError(e),
		}).pipe(
			withStatusesAtom(),
			withErrorAtom()
		),
		withConfirm: action((ctx) => {
			alertDialog.open(ctx, {
				title: translate["auth.logout.title"](),
				onConfirm: () => logout.exec(ctx),
				confirmLabel: translate["auth.logout.confirm"](),
			});
		}, `${name}.withConfirm`),
	}))
)
