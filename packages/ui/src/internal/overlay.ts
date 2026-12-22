/**
 * The shared look of the two modal sheets, Dialog and AlertDialog. They are separate Base UI
 * primitives with identical parts, so the class names live here once.
 */

/**
 * The scrim, as tall as the window with the browser's bars collapsed (`lvh`). Safari 26 tints
 * its status bar and toolbar from what lies under them, so the scrim dims those too and no light
 * strip stays above or below it.
 */
export const overlayBackdrop =
  "fixed inset-x-0 top-0 z-50 h-lvh bg-scrim transition-opacity spring-snap data-starting-style:opacity-0 data-ending-style:opacity-0";

/**
 * Centres the sheet and keeps it inside the window; long content scrolls inside the sheet. On a
 * phone "the window" is what is visible right now (`dvh`: the browser's bars come and go) and
 * ends above the home indicator.
 */
export const overlayViewport =
  "fixed inset-0 z-50 flex max-h-dvh items-center justify-center overflow-hidden p-4 pb-[max(1rem,env(safe-area-inset-bottom))]";

/**
 * The sheet rises 8px into place on `sheet` (twice `--motion-enter-offset`, so reduced motion
 * keeps it still) and leaves by fading, without travel. Behind a nested dialog it steps back a
 * little (`--nested-dialogs` is 0 otherwise); under reduced motion it stays in place and darkens
 * instead, under a layer of the scrim (Base UI draws no backdrop for the nested one). The sheet
 * is its own stacking context (`isolate`) and the layer lies above everything in it, so no part
 * with a z-index of its own (a tab's highlight, a calendar's day) stays bright. Forced colours
 * draw no wash; there the nested dialog's own edge sets it apart.
 */
export const overlayPopup = [
  "relative isolate flex max-h-full w-full max-w-md flex-col gap-5 rounded-2xl bg-sheet p-6 text-base text-fg-body depth-overlay outline-hidden",
  "motion-safe:translate-y-[calc(-0.75rem*var(--nested-dialogs,0))] motion-safe:scale-[calc(1-0.04*var(--nested-dialogs,0))]",
  "after:pointer-events-none after:absolute after:inset-0 after:z-100 after:rounded-[inherit] after:bg-scrim after:opacity-0 after:transition-opacity after:spring-snap forced-colors:after:hidden",
  "motion-reduce:data-nested-dialog-open:after:opacity-100",
  "transition-[opacity,scale,translate] spring-sheet",
  "data-starting-style:translate-y-[calc(var(--motion-enter-offset)*2)] data-starting-style:scale-(--motion-enter-scale) data-starting-style:opacity-0",
  "data-ending-style:opacity-0 data-ending-style:spring-leave",
].join(" ");

/** Room on the right for the close button in the corner. */
export const overlayHeader = "flex flex-col gap-1.5 pr-8";

export const overlayTitle = "text-lg leading-snug font-semibold text-balance text-fg";

export const overlayDescription = "text-fg-body";

/**
 * The part that scrolls when the content is long. It bleeds to the sheet's edges, and keeps 4px
 * of its own so the focus halo of a field at the edge is not clipped. Not positioned, unlike the
 * other boxes that scroll: a dock in it is placed at the sheet's foot, outside what scrolls
 * (`useDockColumn`), and what stands past its end cannot make the page longer, since the
 * viewport around the sheet clips.
 */
export const overlayBody = "-mx-6 -my-1 min-h-0 overflow-y-auto px-6 py-1";

/** Actions, right-aligned: the way out on the left, the committed action last. */
export const overlayFooter = "flex flex-wrap items-center justify-end gap-2 pt-1";
