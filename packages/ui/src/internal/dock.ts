/**
 * Where a part docked at the window's foot stands: an `ActionBar`, a `SearchDock`, a
 * `DockStack` holding both. No `"use client"`: class names only.
 */

/**
 * `fixed`: at the foot of the window, in its middle. `column`: at the foot of the window, in the
 * middle of the box it stands in and as wide (beside a sidebar, and clear of a `DetailPane` in
 * that box), while any of the box is in the window; it keeps its room at the box's end, and what
 * the box holds never moves it. In a dialog it stands at the foot of the dialog's body
 * (`useDockColumn`). `sticky`: at the foot of the box it is the last
 * child of, and of the window while that box is taller; give that box `flex flex-col`. It rides
 * up with the box's end, so it moves when the box gets shorter. `absolute`: at the foot of its
 * nearest positioned box.
 */
export const dockPlaces = {
  fixed: "fixed inset-x-0 bottom-0",
  // `useDockColumn` sets its insets by anchors on its box; until then, and where anchors are
  // not known, it stands across the window.
  column: "fixed inset-x-0 bottom-0",
  absolute: "absolute inset-x-0 bottom-0",
  // In the flow, as the last thing in its box: the end of the page is where it comes to rest.
  sticky: "sticky bottom-0 mt-auto",
} as const;

export type DockPosition = keyof typeof dockPlaces;

/**
 * The place across the foot. Only the docked part itself takes the pointer: the page beside it
 * stays in reach. Above the home indicator on a phone, and 8px off the edges like the site bar.
 */
export const dockPlace =
  "pointer-events-none z-40 flex justify-center px-2 pb-[max(1rem,env(safe-area-inset-bottom))]";

/**
 * The room a part in the `column` place keeps at the end of its box, where a part in the flow
 * stood: as high as the part (`useDockColumn` writes it), so the box's last lines can be
 * scrolled clear of it.
 */
export const dockRoom = "pointer-events-none shrink-0";
