import { Link } from "@/shared/components/config/link/link"
import { Typography } from "@/shared/ui/typography"
import { translate } from "@/shared/locales/helpers"

export const Logotype = () => {
  return (
    <Link
      aria-label={translate["shared.header.logotype"]()}
      href="/"
      className="flex h-full w-fit items-center gap-2"
    >
      <img
        src="/web-app-manifest-512x512.png"
        width={40}
        height={40}
        alt=""
        className="min-w-10 w-10 max-h-10 min-h-10"
      />
      <div className="flex items-end h-10">
        <Typography className="font-[PIXY] leading-6 text-3xl">
          Biomebay
        </Typography>
      </div>
    </Link>
  )
}
