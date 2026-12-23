import { Show, onMount } from "solid-js";
import { Link } from "@/shared/components/link";
import { reatomComponent } from "@/shared/lib/reatom";
import { useAtomAccessor } from "@/shared/lib/utils";
import {
  getSiteVersion,
  switchVersionHref,
} from "@/shared/lib/site-version";
import { translate } from "@/shared/locales/helpers";
import { siteAccessFetch } from "@/shared/models/site-access.model";
import { pageState } from "@/shared/models/page.model";

export const VersionSwitcher = reatomComponent(({ ctx }) => {
  const access = useAtomAccessor(siteAccessFetch.dataAtom);
  const statuses = useAtomAccessor(siteAccessFetch.statusesAtom);
  const urlParsed = useAtomAccessor(pageState.urlParsed);

  onMount(() => {
    if (!statuses().isEverPending && !statuses().isPending) {
      siteAccessFetch(ctx);
    }
  });

  const isAuthorized = () => Boolean(access()?.nickname);
  const pathname = () => urlParsed()?.pathname ?? "/";
  const suffix = () =>
    `${urlParsed()?.searchOriginal ?? ""}${urlParsed()?.hashOriginal ?? ""}`;

  const target = (version: "v1" | "v2") =>
    switchVersionHref(pathname(), version) + suffix();

  const switchTo = (event: MouseEvent, version: "v1" | "v2") => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    window.location.assign(target(version));
  };

  const current = () => getSiteVersion(pathname());

  return (
    <Show when={isAuthorized()}>
      <nav
        class="version-switcher"
        aria-label={translate["site-version.label"]()}
      >
        <Link
          href={target("v1")}
          versionAware={false}
          class="version-switcher-link"
          aria-current={current() === "v1" ? "page" : undefined}
          onClick={(event) => switchTo(event, "v1")}
        >
          V1
        </Link>
        <Link
          href={target("v2")}
          versionAware={false}
          class="version-switcher-link"
          aria-current={current() === "v2" ? "page" : undefined}
          onClick={(event) => switchTo(event, "v2")}
        >
          V2
        </Link>
      </nav>
    </Show>
  );
}, "VersionSwitcher");
