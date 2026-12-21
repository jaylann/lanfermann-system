"use client";

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
} from "react";

import { stackLift, toastColumnLeft, useToasterLift } from "@/components/toast/toaster-lift";
import { dockPlace, dockPlaces, type DockPosition, dockRoom } from "@/internal/dock";
import { useDockColumn, useDockPosition } from "@/internal/dock-column";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";

/** The room between two parts of the stack, in px: `gap-3`, as a toast stands off a dock. */
const GAP = 12;

const DockStackContext = createContext(false);

/**
 * Whether the part stands in a `DockStack`. Such a part leaves its place to the stack: no
 * position of its own, no lift of the toasts of its own. Internal.
 */
export function useDockStack(): boolean {
  return useContext(DockStackContext);
}

/**
 * The classes of a part's place inside a stack: a row of the stack's width, the part in its
 * middle. Only the part itself takes the pointer, as in a place of its own.
 */
export const dockStackRow = "pointer-events-none flex w-full justify-center";

/**
 * How much room the stack takes where the toasts stand, from its parts at rest: each row's face
 * that is there (`data-dock-face` with `data-open`), from the foot up.
 */
function measureStack(column: HTMLElement): number {
  const rows = [...column.children].filter((row): row is HTMLElement => row instanceof HTMLElement);
  const parts = rows.reverse().map((row) => {
    const face = row.querySelector<HTMLElement>("[data-dock-face][data-open]");
    if (!face || face.offsetHeight === 0) return { shown: false, height: 0, right: 0 };
    return { shown: true, height: face.offsetHeight, right: face.getBoundingClientRect().right };
  });
  const foot = column.getBoundingClientRect().bottom;
  return stackLift(parts, foot, GAP, window.innerHeight, toastColumnLeft());
}

export type DockStackProps = Omit<ComponentProps<"div">, "children"> & {
  /**
   * Where the stack stands, as an `ActionBar` does on its own (`fixed`, `column`, `sticky`,
   * `absolute`): `fixed` by default, and `column` inside a `DatabaseView`, at the window's foot
   * across the view, where no change of its records moves it.
   */
  position?: DockPosition;
  /** The parts, from the top down: a `SearchDock`, then an `ActionBar`. */
  children: ReactNode;
};

/**
 * Parts docked at the window's foot that are there at the same time, one above the other: a
 * `SearchDock` over the `ActionBar` of the rows that are chosen. Neither covers the other. When
 * the bar rises the search moves up out of its way, and when the bar leaves the search comes
 * back down into its place, both on springs (`glide`, as a part travels inside its container).
 * A toast stands above the whole stack.
 *
 * Put the parts inside from the top down. They leave their own `position` to the stack.
 */
export function DockStack({
  position: positionProp,
  className,
  children,
  ref,
  ...props
}: DockStackProps) {
  const position = useDockPosition(positionProp);
  const column = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const away = useDockColumn(column, room, position === "column");

  // The bar's place, measured, so a part above it knows how far to come down while the bar is
  // gone. The bar has no part that grows (`Grow`), so a size observer is safe here.
  useLayoutEffect(() => {
    const box = column.current;
    const row = box
      ?.querySelector('[data-slot="action-bar"]')
      ?.closest<HTMLElement>('[data-slot="action-bar-place"]');
    if (!box || !row) return;
    const write = () => box.style.setProperty("--dock-stack-bar", `${row.offsetHeight + GAP}px`);
    write();
    const observer = new ResizeObserver(write);
    observer.observe(row);
    return () => {
      observer.disconnect();
      box.style.removeProperty("--dock-stack-bar");
    };
  }, []);

  useToasterLift(column, true, measureStack);

  return (
    <>
      <div
        ref={mergeRefs(column, ref)}
        data-slot="dock-stack"
        data-dock-away={position === "column" && away ? "" : undefined}
        className={cn(
          dockPlace,
          dockPlaces[position],
          "group/dock-stack flex-col items-center gap-3",
          className,
        )}
        {...props}
      >
        <DockStackContext value={true}>{children}</DockStackContext>
      </div>
      {position === "column" && (
        <div ref={room} aria-hidden data-slot="dock-stack-room" className={dockRoom} />
      )}
    </>
  );
}
