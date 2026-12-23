import { createEffect, on, onCleanup, onMount, type JSXElement } from "solid-js";
import { reatomComponent } from "@/shared/lib/reatom";
import { useAtomAccessor } from "@/shared/lib/utils";
import { siteEdit } from "@/shared/models/site-edit.model";
import { siteEditMode } from "@/shared/models/site-edit-mode.model";
import { createV2Reveal, type V2RevealController } from "./v2-reveal";

export const LandingV2LayoutShell = reatomComponent<{ children: JSXElement }>(({ children }) => {
  const editMode = useAtomAccessor(siteEditMode.active);
  const editDraft = useAtomAccessor(siteEdit.active);

  const isEditing = () => editMode() || editDraft();

  let root: HTMLDivElement | undefined;
  let reveal: V2RevealController | undefined;

  onMount(() => {
    if (!root) return;
    reveal = createV2Reveal(root, isEditing);
  });

  createEffect(
    on(
      isEditing,
      (editing) => {
        if (editing) reveal?.cancel();
      },
      { defer: true },
    ),
  );

  onCleanup(() => {
    reveal?.dispose();
    reveal = undefined;
  });

  return (
    <div
      ref={root}
      class="landing-v2-layout landing-v2"
      data-landing-version="v2"
      data-v2-editing={isEditing() ? "true" : undefined}
    >
      {children}
    </div>
  );
}, "LandingV2LayoutShell");
