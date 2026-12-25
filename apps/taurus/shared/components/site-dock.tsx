import { onMount, Show } from "solid-js";
import { Link } from "@/shared/components/link";
import { EditToolbar } from "@/shared/components/edit/edit-toolbar";
import { reatomComponent } from "@/shared/lib/reatom";
import { useAtomAccessor } from "@/shared/lib/utils";
import {
  editableSitePage,
  getSiteVersion,
  switchVersionHref,
} from "@/shared/lib/site-version";
import { translate } from "@/shared/locales/helpers";
import { siteAccessFetch } from "@/shared/models/site-access.model";
import { pageState } from "@/shared/models/page.model";
import { siteEdit } from "@/shared/models/site-edit.model";
import { setSiteEditMode, siteEditMode } from "@/shared/models/site-edit-mode.model";

/**
 * Single floating surface for staff tools: site version links and the edit-mode
 * entry while browsing, the edit toolbar while editing.
 */
export const SiteDock = reatomComponent(({ ctx }) => {
  const access = useAtomAccessor(siteAccessFetch.dataAtom);
  const statuses = useAtomAccessor(siteAccessFetch.statusesAtom);
  const urlParsed = useAtomAccessor(pageState.urlParsed);
  const editMode = useAtomAccessor(siteEditMode.active);
  const editing = useAtomAccessor(siteEdit.active);

  onMount(() => {
    if (!statuses().isEverPending && !statuses().isPending) {
      siteAccessFetch(ctx);
    }
  });

  const pathname = () => urlParsed()?.pathname ?? "/";
  const editablePage = () => editableSitePage(pathname());
  const isAuthorized = () => Boolean(access()?.nickname);
  const isEditing = () => Boolean(editablePage()) && editMode();
  const showSwitch = () => isAuthorized() && !isEditing();
  const showEntry = () =>
    Boolean(editablePage()) && Boolean(access()?.canEdit) && !editMode();
  const showToolbar = () => isEditing() && editing();
  const visible = () => showSwitch() || showEntry() || showToolbar();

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
    <Show when={visible()}>
      <div class={showToolbar() ? "site-dock site-dock--editing" : "site-dock"}>
        <Show when={showSwitch()}>
          <nav
            class="site-dock-versions"
            aria-label={translate["site-version.label"]()}
          >
            <Link
              href={target("v1")}
              versionAware={false}
              class="site-dock-link"
              aria-current={current() === "v1" ? "page" : undefined}
              onClick={(event) => switchTo(event, "v1")}
            >
              V1
            </Link>
            <Link
              href={target("v2")}
              versionAware={false}
              class="site-dock-link"
              aria-current={current() === "v2" ? "page" : undefined}
              onClick={(event) => switchTo(event, "v2")}
            >
              V2
            </Link>
          </nav>
        </Show>
        <Show when={showEntry()}>
          <button
            type="button"
            class="button px-3 py-1.5 text-xs text-neutral-50"
            onClick={() => setSiteEditMode(ctx, true)}
          >
            {translate["edit.enter"]()}
          </button>
        </Show>
        <Show when={showToolbar()}>
          <EditToolbar />
        </Show>
      </div>
    </Show>
  );
}, "SiteDock");
