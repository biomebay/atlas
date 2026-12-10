import { Link } from "@/shared/components/config/link/link";
import { type ReactNode } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { translate } from "@/shared/locales/helpers";
import { Typography } from "@/shared/ui/typography";
import { EmptyState, emptyActionClass } from "@/shared/ui/empty-state";

const Back = () => (
  <Link href="/" className={emptyActionClass}>
    {translate["shared.error-page.to-back"]()}
  </Link>
)

const NotFoundPage = () => (
  <EmptyState
    icon="sprite:search"
    title={translate["shared.error-page.404.title"]()}
    description={translate["shared.error-page.404.description"]()}
    action={<Back />}
  />
)

const ErrorPage = () => {
  const { abortReason } = usePageContext();
  const msg = typeof abortReason === 'string' ? abortReason : ""

  return (
    <div className="flex flex-col items-center gap-4">
      <Typography className="text-xl lg:text-2xl text-center font-semibold">
        {translate["shared.error-page.500.description"]()}
      </Typography>
      {import.meta.env.DEV && (
        <span className="text-red text-[12px]">{msg}</span>
      )}
      <Back />
    </div>
  )
}

const VARIANTS: Record<string, ReactNode> = {
  "404": <NotFoundPage />,
  "500": <ErrorPage />
}

export default function Page() {
  const { is404 } = usePageContext();

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      {VARIANTS[is404 ? "404" : "500"]}
    </div>
  );
}
