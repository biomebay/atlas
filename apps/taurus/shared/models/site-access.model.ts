import { reatomAsync, withDataAtom, withStatusesAtom } from "@reatom/framework";
import { fetchSiteAccess, type SiteAccess } from "@/shared/api/site";

export const siteAccessFetch = reatomAsync(
  async () => fetchSiteAccess({}),
  "siteAccessFetch",
).pipe(
  withDataAtom(null as SiteAccess | null),
  withStatusesAtom(),
);
