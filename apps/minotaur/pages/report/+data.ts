import { logRouting } from "@/shared/lib/log"
import { wrapTitle } from "@/shared/lib/helpers"
import { useConfig } from "vike-react/useConfig"
import { type PageContext } from "vike/types"
import { translate } from "@/shared/locales/helpers"

function metadata() {
  const title = wrapTitle(translate["report.title"]())
  const description = translate["report.description"]()

  return {
    title,
    description,
  }
}

export async function data(pageCtx: PageContext) {
  logRouting(pageCtx.urlPathname, "data")

  const config = useConfig()
  config(metadata())
}
