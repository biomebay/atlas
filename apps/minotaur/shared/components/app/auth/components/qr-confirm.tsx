import { reatomComponent, useUpdate } from "@reatom/npm-react";
import { spawn } from "@reatom/framework";
import { Button } from "@/shared/ui/button";
import { CardWithBorder } from "@/shared/ui/card-with-border";
import { Icon } from "@/shared/ui/icon";
import { IconLoader } from "@/shared/ui/icon-loader";
import { Typography } from "@/shared/ui/typography";
import { Link } from "@/shared/components/config/link/link";
import { translate } from "@/shared/locales/helpers";
import { pageState } from "@/shared/models/page-context.model";
import { authLoginQRIsErrorAtom, qrLogin, qrState } from "../models/qr.model";

const QrConfirmMessage = ({ icon, title, description }: {
  icon: "sprite:check" | "sprite:x";
  title: string;
  description: string;
}) => (
  <div className="flex flex-col items-center gap-4 py-6 text-center">
    <Icon name={icon} className={`size-8 ${icon === "sprite:check" ? "text-green-500" : "text-red"}`} />
    <div className="flex flex-col items-center gap-1.5">
      <Typography className="text-lg font-semibold">{title}</Typography>
      <Typography color="gray" className="text-sm">{description}</Typography>
    </div>
    <Link
      href="/"
      className="rounded-xl bg-neutral-800 px-4 py-2 text-sm font-semibold duration-150 hover:bg-neutral-700"
    >
      {translate["auth.qr-confirm.back"]()}
    </Link>
  </div>
);

export const QrConfirmCard = reatomComponent(({ ctx }) => {
  const search = ctx.spy(pageState.urlParsed)?.search;
  const token = search?.token ?? "";

  useUpdate((updateCtx, nextToken) => {
    if (!nextToken) return;

    qrState.verify.status.reset(updateCtx);
    qrLogin.verify.validateToken(updateCtx, nextToken);
  }, [token]);

  const validatePending = ctx.spy(qrLogin.verify.validateToken.statusesAtom).isPending;
  const validated = ctx.spy(qrLogin.verify.validateToken.dataAtom);
  const status = ctx.spy(qrState.verify.status);
  const error = ctx.spy(authLoginQRIsErrorAtom) || ctx.spy(qrLogin.verify.validateToken.errorAtom);
  const pending = ctx.spy(qrLogin.verify.confirm.statusesAtom).isPending
    || ctx.spy(qrLogin.verify.decline.statusesAtom).isPending;

  if (!token) {
    return (
      <CardWithBorder contentClassName="flex flex-col gap-4 p-4 sm:p-6">
        <QrConfirmMessage
          icon="sprite:x"
          title={translate["auth.qr-confirm.invalid"]()}
          description={translate["auth.qr-confirm.invalid-description"]()}
        />
      </CardWithBorder>
    );
  }

  if (validatePending) {
    return (
      <CardWithBorder contentClassName="flex items-center justify-center p-10">
        <IconLoader />
      </CardWithBorder>
    );
  }

  const data = validated?.result;

  if (error || !data || typeof data === "boolean") {
    return (
      <CardWithBorder contentClassName="flex flex-col gap-4 p-4 sm:p-6">
        <QrConfirmMessage
          icon="sprite:x"
          title={translate["auth.qr-confirm.invalid"]()}
          description={translate["auth.qr-confirm.invalid-description"]()}
        />
      </CardWithBorder>
    );
  }

  if (status === "confirmed") {
    return (
      <CardWithBorder contentClassName="flex flex-col gap-4 p-4 sm:p-6">
        <QrConfirmMessage
          icon="sprite:check"
          title={translate["auth.qr-confirm.confirmed"]()}
          description={translate["auth.qr-confirm.confirmed-description"]()}
        />
      </CardWithBorder>
    );
  }

  if (status === "declined") {
    return (
      <CardWithBorder contentClassName="flex flex-col gap-4 p-4 sm:p-6">
        <QrConfirmMessage
          icon="sprite:x"
          title={translate["auth.qr-confirm.declined"]()}
          description={translate["auth.qr-confirm.declined-description"]()}
        />
      </CardWithBorder>
    );
  }

  return (
    <CardWithBorder contentClassName="flex flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-col gap-1.5">
        <Typography className="text-lg font-semibold">
          {translate["auth.qr-confirm.title"]()}
        </Typography>
        <Typography color="gray" className="text-sm">
          {translate["auth.qr-confirm.request"]({ browser: data.browser })}
        </Typography>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          background="positive"
          className="w-full font-semibold"
          disabled={pending}
          onClick={() => spawn(ctx, (spawnCtx) => qrLogin.verify.confirm(spawnCtx))}
        >
          {translate["auth.qr-confirm.confirm"]()}
        </Button>
        <Button
          variant="danger"
          className="w-full font-semibold"
          disabled={pending}
          onClick={() => spawn(ctx, (spawnCtx) => qrLogin.verify.decline(spawnCtx))}
        >
          {translate["auth.qr-confirm.decline"]()}
        </Button>
      </div>
    </CardWithBorder>
  );
}, "QrConfirmCard");
