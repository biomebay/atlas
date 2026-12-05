import type { AtomMut } from "@reatom/framework"
import { reatomComponent } from "@reatom/npm-react"
import { createContext, useContext, useRef, type PropsWithChildren } from "react"
import {
	DrawerContent, DrawerHeader, DrawerRoot, DrawerTrigger, type DrawerSide
} from "@repo/ui"

type VaulContentProps = PropsWithChildren & {
	side?: DrawerSide,
	className?: string,
	draggable?: boolean,
	onSwipeClose?: () => void,
}

export const VaulTrigger = DrawerTrigger
export const VaulHeader = DrawerHeader

const VaulCloseContext = createContext<(() => void) | null>(null)

export const VaulContent = ({
	side = "bottom", className, children, draggable = false, onSwipeClose
}: VaulContentProps) => {
	const startY = useRef<number | null>(null)
	const close = useContext(VaulCloseContext)
	const closeOnSwipe = onSwipeClose ?? close

	return (
		<DrawerContent
			side={side}
			grabber={side === "bottom"}
			draggable={draggable}
			onGrabberPointerDown={(event) => {
				startY.current = event.clientY
			}}
			onGrabberPointerUp={(event) => {
				const start = startY.current
				startY.current = null
				if (start !== null && event.clientY - start > 60) closeOnSwipe?.()
			}}
			onGrabberPointerCancel={() => {
				startY.current = null
			}}
			className={[
				`bg-neutral-900 border-neutral-700/60 text-neutral-50
				after:absolute after:inset-x-0 after:top-full after:h-[200%]
				after:bg-neutral-900 after:content-['']`,
				className,
			].filter(Boolean).join(" ")}
		>
			{children}
		</DrawerContent>
	)
}

export const Vaul = reatomComponent<PropsWithChildren & { openAtom: AtomMut<boolean> }>(
	({ ctx, children, openAtom }) => {
		const open = ctx.spy(openAtom)

		return (
			<VaulCloseContext.Provider value={() => openAtom(ctx, false)}>
				<DrawerRoot open={open} onOpenChange={(next) => openAtom(ctx, next)}>
					{children}
				</DrawerRoot>
			</VaulCloseContext.Provider>
		)
	}, "Vaul")
