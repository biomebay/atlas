import { action, atom } from "@reatom/framework";

export type ArtParallaxState = {
  /** Normalized [-1, 1] pointer position inside the hovered art section. */
  x: number;
  y: number;
};

const INITIAL: ArtParallaxState = {
  x: 0,
  y: 0,
};

export const artParallax = atom<ArtParallaxState>(INITIAL, "art.parallax");

export const setArtParallax = action((ctx, state: ArtParallaxState) => {
  artParallax(ctx, state);
}, "art.setParallax");

export const resetArtParallax = action((ctx) => {
  artParallax(ctx, INITIAL);
}, "art.resetParallax");
