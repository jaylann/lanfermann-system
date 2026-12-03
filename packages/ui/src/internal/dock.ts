/**
 * Where a part docked at the window's foot stands: an `ActionBar`, a `SearchDock`, a
 * `DockStack` holding both. No `"use client"`: class names only.
 */

/**
 * `fixed`: at the foot of the window, in its middle. `sticky`: at the foot of the box it is the
 * last child of, and of the window while that box is taller (beside a sidebar, where the middle
 * of the window is not the middle of the list); give that box `flex flex-col`. `absolute`: at
 * the foot of its nearest positioned box.
 */
export const dockPlaces = {
  fixed: "fixed inset-x-0 bottom-0",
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
