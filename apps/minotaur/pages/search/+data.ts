import type { PageContext } from "vike/types"
import { useConfig } from "vike-react/useConfig"
import { wrapTitle } from "@/shared/lib/helpers"
import { translate } from "@/shared/locales/helpers"

export async function data(_pageCtx: PageContext) {
  const config = useConfig()

  config({
    title: wrapTitle(translate["search.title"]()),
    description: translate["search.description"](),
  })
}
