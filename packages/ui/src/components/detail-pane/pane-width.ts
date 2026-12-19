/*
 * The width of a pane the reader resizes (`DetailPaneLayout`'s `resize`), in rem, pure: what
 * the bounds, the window and a key on the grip make of it. The layout draws it
 * (`pane-resize.tsx`); where it is kept is the app's own.
 */

/** How narrow and how wide the reader may make a pane, in rem. */
export type PaneBounds = {
  min: number;
  max: number;
};

/** `width` inside `bounds`; where they cross (no room for the least), the least wins. */
export function clampPaneWidth(width: number, { min, max }: PaneBounds): number {
  return Math.max(min, Math.min(width, max));
}

/**
 * The widest a pane may stand in a layout `layout` rem wide, so the content beside it keeps
 * `room`: what is left after that and the gutter in front of the pane (`gap`).
 */
export function widestPane(layout: number, room: number, gap: number): number {
  return layout - room - gap;
}

/**
 * A CSS length in rem, where it is written in rem or px (as `--detail-pane-gap` and
 * `--detail-pane-width` are); none for anything else.
 */
export function lengthInRem(value: string, remPixels: number): number | undefined {
  const match = /^\s*(-?\d*\.?\d+)(rem|px)\s*$/.exec(value);
  if (!match) return undefined;
  const amount = Number(match[1]);
  return match[2] === "rem" ? amount : amount / remPixels;
}

/** The step of an arrow key, and of one with Shift. */
const STEP = 1;
const LEAP = 4;

/** A key pressed on the grip, with what was held with it. */
export type GripKey = {
  key: string;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
};

/** Whether a key came with Alt, Ctrl or Cmd: then it is the browser's (back, a new tab). */
function held({ altKey, ctrlKey, metaKey }: GripKey): boolean {
  return altKey || ctrlKey || metaKey;
}

/** Whether a key on the grip gives the pane its own width back: Enter alone. */
export function isResetKey(event: GripKey): boolean {
  return event.key === "Enter" && !held(event);
}

/**
 * The width a key on the grip gives a pane `width` wide, unclamped; none for any other key
 * and for one held with Alt, Ctrl or Cmd. The pane stands at the end, so the arrow that points
 * away from it widens it (Left, or Right where the page is written from the right, `rtl`) and
 * the other narrows it, by a rem (four with Shift); Home is its least and End its most, as a
 * separator's are.
 */
export function widthAfterKey(
  event: GripKey,
  { width, bounds, rtl = false }: { width: number; bounds: PaneBounds; rtl?: boolean },
): number | undefined {
  if (held(event)) return undefined;
  const step = event.shiftKey ? LEAP : STEP;
  switch (event.key) {
    case "ArrowLeft":
      return rtl ? width - step : width + step;
    case "ArrowRight":
      return rtl ? width + step : width - step;
    case "Home":
      return bounds.min;
    case "End":
      return bounds.max;
    default:
      return undefined;
  }
}
