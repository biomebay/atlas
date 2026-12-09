import { wrapTitle } from "@/shared/lib/helpers"
import { logRouting } from "@/shared/lib/log"
import { translate } from "@/shared/locales/helpers"
import { useConfig } from "vike-react/useConfig"
import { type PageContext } from "vike/types"

function metadata() {
  return {
    title: wrapTitle(translate["payments.topup.page.title"]()),
    description: translate["payments.topup.page.description"](),
  }
}

export function data(pageCtx: PageContext) {
  logRouting(pageCtx.urlPathname, "data")

  const config = useConfig()
  config(metadata())
}
