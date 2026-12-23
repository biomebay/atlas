import {
  createEffect,
  onCleanup,
  onMount,
  type JSX,
  type JSXElement,
} from "solid-js";
import { reatomComponent } from "@/shared/lib/reatom";
import { useAtomAccessor } from "@/shared/lib/utils";
import { siteEdit } from "@/shared/models/site-edit.model";
import { siteEditMode } from "@/shared/models/site-edit-mode.model";
import {
  artParallax,
  resetArtParallax,
  setArtParallax,
} from "@/shared/models/art-parallax.model";
import { attachArtParallax, type ArtParallaxController } from "@/shared/lib/art-parallax";

/** V2-only #page-content wrapper; V1 keeps a plain div. */
export const ArtParallaxPage = reatomComponent<{ children: JSXElement }>(
  ({ ctx, children }) => {
    const editMode = useAtomAccessor(siteEditMode.active);
    const editDraft = useAtomAccessor(siteEdit.active);
    const parallax = useAtomAccessor(artParallax);
    const isEditing = () => editMode() || editDraft();

    let root: HTMLDivElement | undefined;
    let controller: ArtParallaxController | undefined;

    onMount(() => {
      if (!root || !root.querySelector(".landing-v2")) return;
      controller = attachArtParallax(
        root,
        (state) => setArtParallax(ctx, state),
        () => resetArtParallax(ctx),
        isEditing,
      );
    });

    createEffect(() => {
      const editing = isEditing();
      if (typeof document !== "undefined") {
        document.documentElement.toggleAttribute(
          "data-art-parallax-off",
          editing,
        );
      }
      if (editing) resetArtParallax(ctx);
    });

    onCleanup(() => {
      controller?.dispose();
      controller = undefined;
      resetArtParallax(ctx);
      if (typeof document !== "undefined") {
        document.documentElement.removeAttribute("data-art-parallax-off");
      }
    });

    const rootStyle = (): JSX.CSSProperties => {
      const state = parallax();
      return {
        "--art-px": state.x.toFixed(3),
        "--art-py": state.y.toFixed(3),
      } as JSX.CSSProperties;
    };

    return (
      <div id="page-content" ref={root} style={rootStyle()}>
        {children}
      </div>
    );
  },
  "ArtParallaxPage",
);
