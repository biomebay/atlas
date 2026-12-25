import type { JSX } from "solid-js";
import { cn } from "@/shared/lib/utils";

export const chestGuiWindowClass = `
  chest-menu-panel w-full max-w-[352px] max-h-[calc(100dvh-6rem)] overflow-y-auto
  border-2 border-black bg-[#c6c6c6] text-[#383838]
`;

export const chestGuiFrameClass = `
  border-t-[4px] border-l-[4px] border-r-[4px] border-b-[4px]
  border-t-white border-l-white border-r-[#555555] border-b-[#555555]
  p-2
`;

export const chestGuiSlotClass = `
  group relative flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-1
  border-2 border-t-[#373737] border-l-[#373737] border-r-white border-b-white
  bg-[#8b8b8b] p-1 text-center text-[#383838] outline-none
  hover:bg-[#9a9a9a] active:translate-y-[1px] active:bg-[#777777]
  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black
`;

export const chestGuiIconSlotClass = `
  flex size-9 shrink-0 items-center justify-center border-2
  border-t-[#373737] border-l-[#373737] border-r-white border-b-white
  bg-[#8b8b8b]
`;

export const chestGuiButtonClass = `
  flex min-h-10 cursor-pointer items-center justify-center gap-1.5 px-2
  border-2 border-t-[#373737] border-l-[#373737] border-r-white border-b-white
  bg-[#8b8b8b] text-[12px] leading-none text-[#383838] outline-none
  hover:bg-[#9a9a9a] active:translate-y-[1px] active:bg-[#777777]
  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black
`;

export const chestGuiBackButtonClass = `
  flex min-h-8 shrink-0 cursor-pointer items-center justify-center gap-1 px-2
  border-2 border-t-[#373737] border-l-[#373737] border-r-white border-b-white
  bg-[#8b8b8b] text-[10px] leading-none text-[#383838] outline-none
  hover:bg-[#9a9a9a] active:translate-y-[1px]
  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black
`;

export const chestGuiMiniButtonClass = `
  flex size-8 shrink-0 cursor-pointer items-center justify-center
  border-2 border-t-[#373737] border-l-[#373737] border-r-white border-b-white
  bg-[#8b8b8b] text-[#383838] outline-none hover:bg-[#9a9a9a] active:translate-y-[1px]
  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black
`;

export const chestGuiValueButtonClass = `
  flex h-8 min-w-[96px] cursor-pointer items-center justify-center border-2
  border-t-[#373737] border-l-[#373737] border-r-white border-b-white
  bg-[#8b8b8b] px-2 text-[12px] leading-none text-[#383838] outline-none
  hover:bg-[#9a9a9a] active:translate-y-[1px]
  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black
`;

export function ChestGuiWindow(props: { class?: string; children: JSX.Element }) {
  return (
    <div class={cn(chestGuiWindowClass, props.class)}>
      <div class={chestGuiFrameClass}>{props.children}</div>
    </div>
  );
}
