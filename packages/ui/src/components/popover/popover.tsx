"use client";

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";

import { ButtonGroupContext } from "@/components/button-group/button-group-context";
import { useGround, useGroundMode } from "@/components/ground/ground";
import { useClosingPopup } from "@/internal/closing-popup";
import { popupMotion, sheetFades, sheetRoom, sheetScrolls } from "@/internal/popup";
import { SheetGround } from "@/internal/sheet-ground";
import { cn, mergeClassName } from "@/lib/cn";

/**
 * A small sheet anchored to what opened it: a few fields, an explanation, a filter. It may hold
 * controls, unlike a tooltip. If it needs a decision before anything else can happen, use a
 * `Dialog`.
 */
export const Popover = PopoverPrimitive.Root;

export type PopoverTriggerProps = PopoverPrimitive.Trigger.Props;

export function PopoverTrigger(props: PopoverTriggerProps) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

export type PopoverContentProps = PopoverPrimitive.Popup.Props &
  Pick<
    PopoverPrimitive.Positioner.Props,
    | "side"
    | "align"
    | "sideOffset"
    | "alignOffset"
    | "anchor"
    | "collisionPadding"
    | "collisionAvoidance"
  >;

/**
 * The sheet. It is never taller than the room there is between its trigger and the window's edge, also
 * with a `max-h-80` of its own: what does not fit scrolls in it and fades at the edge where it goes on,
 * as in a `ScrollFade`. A sheet that fits is not a scrolling box and cuts nothing.
 *
 * A list in it that scrolls by itself (a `ScrollFade`, `overflow-y-auto`) gives way first, down to two
 * rows, so a title over it stays in sight; nothing else is squeezed. For one that stands deeper inside,
 * the part of the sheet around it takes `min-h-0`, and the list a least height of its own. A header that
 * sticks to the top of the sheet would fade with it: `data-fade-edges="end"` leaves the top as it is.
 */
export function PopoverContent({
  className,
  side = "bottom",
  align = "center",
  sideOffset = 8,
  alignOffset,
  anchor,
  collisionPadding,
  collisionAvoidance,
  ...props
}: PopoverContentProps) {
  const ground = useGround();
  const groundMode = useGroundMode();
  const popupRef = useClosingPopup(props.ref, props.finalFocus);
  return (
    <PopoverPrimitive.Portal>
      {/* A sheet opened from a key of a ButtonGroup is not part of the group: its buttons and
          fields keep their own look, though React's context reaches through the portal. */}
      <ButtonGroupContext value={undefined}>
        <PopoverPrimitive.Positioner
          data-slot="popover-positioner"
          side={side}
          align={align}
          sideOffset={sideOffset}
          alignOffset={alignOffset}
          // Where the sheet should hang from something other than its trigger: a whole field.
          anchor={anchor}
          // How far it stays off the window's edges.
          collisionPadding={collisionPadding}
          // Where it goes instead when its side has no room for it.
          collisionAvoidance={collisionAvoidance}
          className={cn("z-50 max-w-(--available-width)", sheetRoom)}
        >
          <PopoverPrimitive.Popup
            data-slot="popover-content"
            data-theme={ground}
            data-mode={groundMode}
            {...sheetFades}
            className={mergeClassName(
              [
                sheetScrolls,
                "flex w-72 flex-col gap-3 rounded-xl bg-sheet p-4 text-control text-fg-body depth-floating",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                popupMotion,
              ],
              className,
            )}
            {...props}
            ref={popupRef}
          />
          <SheetGround />
        </PopoverPrimitive.Positioner>
      </ButtonGroupContext>
    </PopoverPrimitive.Portal>
  );
}

/** Names the popover for assistive tech. A short sentence. */
export function PopoverTitle({ className, ...props }: PopoverPrimitive.Title.Props) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      className={mergeClassName("text-base leading-snug font-semibold text-fg", className)}
      {...props}
    />
  );
}

export function PopoverDescription({ className, ...props }: PopoverPrimitive.Description.Props) {
  return (
    <PopoverPrimitive.Description
      data-slot="popover-description"
      className={mergeClassName("text-fg-body", className)}
      {...props}
    />
  );
}

/** Closes the popover. Render a `Button` through it: `<PopoverClose render={<Button />}>`. */
export function PopoverClose(props: PopoverPrimitive.Close.Props) {
  return <PopoverPrimitive.Close data-slot="popover-close" {...props} />;
}
