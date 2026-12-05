import { Drawer as ArkDrawer } from "@ark-ui/react/drawer";
import { Portal } from "@ark-ui/react/portal";
import type { ComponentProps, PropsWithChildren, ReactNode } from "react";
import { cn } from "./cn";

export type DrawerSide = "bottom" | "left" | "right";

const POSITIONER: Record<DrawerSide, string> = {
	bottom: "items-end justify-center",
	left: "items-stretch justify-start",
	right: "items-stretch justify-end",
};

const SHAPE: Record<DrawerSide, string> = {
	bottom: "max-h-[80dvh] w-full rounded-t-lg border-t",
	left: "h-full w-3/4 rounded-r-lg border-r",
	right: "h-full w-3/4 rounded-l-lg border-l",
};

const SLIDE: Record<DrawerSide, string> = {
	bottom: "data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom",
	left: "data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left",
	right: "data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
};

type DrawerRootProps = PropsWithChildren<{
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/**
	 * A drawer is modal by default: it traps focus and blocks the page below.
	 * Pass `modal: false` only for a non-blocking side panel.
	 */
	modal?: boolean;
	trapFocus?: boolean;
	preventScroll?: boolean;
	restoreFocus?: boolean;
	closeOnInteractOutside?: boolean;
	closeOnEscape?: boolean;
}>;

/**
 * Bottom sheet shell shared by the Biomebay apps: the same geometry, backdrop and
 * grabber as the minotaur drawer. Colours come from the app through `className`,
 * so it works with the neutral palette and with the fumadocs tokens.
 */
export function DrawerRoot({
	open,
	onOpenChange,
	modal = true,
	trapFocus = true,
	preventScroll = true,
	restoreFocus = true,
	closeOnInteractOutside = true,
	closeOnEscape = true,
	children,
}: DrawerRootProps) {
	return (
		<ArkDrawer.Root
			open={open}
			onOpenChange={({ open: next }) => onOpenChange(next)}
			modal={modal}
			trapFocus={trapFocus}
			preventScroll={preventScroll}
			restoreFocus={restoreFocus}
			closeOnInteractOutside={closeOnInteractOutside}
			closeOnEscape={closeOnEscape}
			lazyMount
			unmountOnExit
		>
			{children}
		</ArkDrawer.Root>
	);
}

type DrawerTriggerProps = PropsWithChildren<{
	asChild?: boolean;
	className?: string;
}>;

export function DrawerTrigger({ children, asChild, className }: DrawerTriggerProps) {
	return (
		<ArkDrawer.Trigger asChild={asChild} className={className}>
			{children}
		</ArkDrawer.Trigger>
	);
}

type DrawerContentProps = PropsWithChildren<
	Omit<ComponentProps<typeof ArkDrawer.Content>, "children"> & {
		side?: DrawerSide;
		/** The grabber is a bottom-sheet affordance; side drawers hide it. */
		grabber?: boolean;
		/** Swipe-to-close handlers attached to the grabber. */
		onGrabberPointerDown?: ComponentProps<"div">["onPointerDown"];
		onGrabberPointerUp?: ComponentProps<"div">["onPointerUp"];
		onGrabberPointerCancel?: ComponentProps<"div">["onPointerCancel"];
		/**
		 * Swipe the whole panel by dragging its content. Off by default: a press
		 * anywhere inside the panel (inputs, buttons, scroll areas) would
		 * otherwise start a drag and can get stuck following the pointer.
		 * Bottom sheets still drag from the grabber.
		 */
		draggable?: boolean;
	}
>;

export function DrawerContent({
	side = "bottom",
	className,
	children,
	grabber = true,
	draggable = false,
	onGrabberPointerDown,
	onGrabberPointerUp,
	onGrabberPointerCancel,
	...props
}: DrawerContentProps) {
	return (
		<Portal>
			<ArkDrawer.Backdrop
				className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm duration-200
          data-[state=open]:animate-in data-[state=open]:fade-in
          data-[state=closed]:animate-out data-[state=closed]:fade-out
          motion-reduce:animate-none"
			/>
			<ArkDrawer.Positioner className={cn("fixed inset-0 z-50 flex", POSITIONER[side])}>
				<ArkDrawer.Content
					draggable={draggable}
					className={cn(
						`pointer-events-auto relative flex h-fit flex-col gap-4 p-2
            text-start outline-none duration-200
            data-[state=open]:animate-in data-[state=closed]:animate-out
            motion-reduce:animate-none`,
						SHAPE[side],
						SLIDE[side],
						className,
					)}
					{...props}
				>
					{grabber ? (
						<ArkDrawer.Grabber
							className="mx-auto -my-2 flex h-10 w-full shrink-0 cursor-grab items-center justify-center active:cursor-grabbing"
							onPointerDown={onGrabberPointerDown}
							onPointerUp={onGrabberPointerUp}
							onPointerCancel={onGrabberPointerCancel}
						>
							<ArkDrawer.GrabberIndicator className="h-1 w-9 rounded-sm bg-neutral-600" />
						</ArkDrawer.Grabber>
					) : null}
					{children}
				</ArkDrawer.Content>
			</ArkDrawer.Positioner>
		</Portal>
	);
}

type DrawerHeaderProps = {
	title: string;
	description?: string;
	actions?: ReactNode;
};

export function DrawerHeader({ title, description, actions }: DrawerHeaderProps) {
	return (
		<div className="flex w-full items-start gap-2">
			<div className="flex min-w-0 flex-col gap-1">
				<ArkDrawer.Title className="w-full text-left text-2xl font-semibold leading-6">{title}</ArkDrawer.Title>
				<ArkDrawer.Description className="hidden">{description}</ArkDrawer.Description>
			</div>
			{actions ? <div className="ms-auto shrink-0">{actions}</div> : null}
		</div>
	);
}

export { ArkDrawer as DrawerPrimitives };
