import "@/shared/styles/landing-v2.css";

import type { JSXElement } from "solid-js";
import { LandingV2LayoutShell } from "./(components)/layout-shell";

/** /v2/** layout, nested under renderer/+Layout.tsx. */
export default function LandingV2Layout(props: { children: JSXElement }) {
  return <LandingV2LayoutShell>{props.children}</LandingV2LayoutShell>;
}
