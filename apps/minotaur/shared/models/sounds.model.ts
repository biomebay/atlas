import {
  type AudioPatch,
  definePatch,
  ensureReady,
  type PlayOptions,
} from "@web-kits/audio";
import { action, atom, withAssign } from "@reatom/framework";
import { appearanceState } from "../components/app/settings/models/settings-appearance.model";

let instance: Nullable<AudioPatch> = null

/** Keys of the generated `minimal` patch; keep in sync when the patch changes. */
const SOUND_NAMES = [
  "tap", "click", "key-press", "toggle-on", "toggle-off", "checkbox",
  "select", "deselect", "hover", "tab-switch", "expand", "collapse",
  "page-enter", "page-exit", "success", "error", "warning", "notification",
  "info", "copy", "send", "delete", "undo", "pop", "swoosh", "slide",
] as const

export type SoundName = typeof SOUND_NAMES[number]

const soundNames = new Set<string>(SOUND_NAMES)

export const isSoundName = (value: string): value is SoundName => soundNames.has(value)

export type SoundPlayOptions = PlayOptions & {
  /** Plays even when interface sounds are disabled; used by the settings preview. */
  force?: boolean
}

export const sound = atom(null, "sound").pipe(
  withAssign((_, name) => ({
    init: action(async () => {
      if (instance) return

      const { minimal } = await import("../../.web-kits/index")
      instance = definePatch(minimal._patch)

      if (typeof document !== "undefined") {
        document.addEventListener("pointerdown", () => { void ensureReady() }, { once: true })
      }
    }, `${name}.init`),
    play: action((ctx, playName: SoundName, { force, ...opts }: SoundPlayOptions = {}) => {
      if (!instance) return
      if (!force && !ctx.get(appearanceState.soundsEnabled)) return

      try {
        instance.play(playName, opts)
      } catch {
        // A broken sound must not break the action it accompanies.
      }
    }, `${name}.play`),
  }))
)
