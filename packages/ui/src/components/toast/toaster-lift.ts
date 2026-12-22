"use client";

import { type RefObject, useEffect } from "react";

/** How much of the window's foot each docked part takes right now, by a key of its own. */
const lifts = new Map<symbol, number>();
/** Called when a part takes more or less of the foot (`toaster-surface.ts`). */
export const liftWatchers = new Set<() => void>();

/** The custom property the `Toaster`'s stack reads: the tallest docked part decides. */
function write(): void {
  const lift = Math.max(0, ...lifts.values());
  const root = document.documentElement;
  if (lift > 0) root.style.setProperty("--toaster-lift", `${lift}px`);
  else root.style.removeProperty("--toaster-lift");
  // Said as an attribute too, so the stack can tell rising (at once) from coming back down
  // (once the part that held it up has faded).
  root.toggleAttribute("data-toaster-lifted", lift > 0);
}

/** Sets how much of the window's foot one part takes, by its key; 0 is nothing. */
export function setLift(key: symbol, lift: number): void {
  if ((lifts.get(key) ?? 0) === lift) return;
  if (lift > 0) lifts.set(key, lift);
  else lifts.delete(key);
  write();
  for (const told of liftWatchers) told();
}

/** How much of the window's foot the other parts take. */
export function liftBeside(key: symbol): number {
  return Math.max(0, ...[...lifts].map(([other, lift]) => (other === key ? 0 : lift)));
}

/** A part counts as docked while its lower edge is within this many px of the window's foot. */
const FOOT = 64;
/** The stack's own column where no `Toaster` is in the page to measure: 24px in, 360px wide. */
const COLUMN = 384;

/**
 * How much room a part takes at the window's foot where the toasts stand: the distance from its
 * top edge to the window's foot, or nothing if it is not at the foot (a sticky bar that has not
 * reached it) or stands clear of the toasts' column (a narrow bar in the middle of a wide
 * window). Its place is read without the way it still has to travel, so a bar that is rising
 * is measured where it will stand.
 */
export function liftOf(
  part: { top: number; bottom: number; right: number },
  travel: number,
  windowHeight: number,
  columnLeft: number,
): number {
  const top = part.top - travel;
  const bottom = part.bottom - travel;
  const atFoot = bottom > windowHeight - FOOT && top < windowHeight;
  const inColumn = part.right > columnLeft;
  return atFoot && inColumn ? Math.max(0, windowHeight - top) : 0;
}

/**
 * Where the toasts' column begins, from the left of the window. A little before it, so a bar
 * that almost touches a toast still lifts it.
 */
export function toastColumnLeft(): number {
  const stack = document.querySelector('[data-slot="toast-viewport"]')?.getBoundingClientRect();
  return (stack ? stack.left : window.innerWidth - Math.min(COLUMN, window.innerWidth)) - 12;
}

/**
 * How much room one docked part takes at the window's foot where the toasts stand (`liftOf`),
 * measured where it will stand once it has risen.
 */
export function measureDocked(element: HTMLElement): number {
  const box = element.getBoundingClientRect();
  if (box.width === 0 && box.height === 0) return 0;
  const moved = getComputedStyle(element).translate;
  const travel = moved === "none" ? 0 : Number.parseFloat(moved.split(" ")[1] ?? "0") || 0;
  return liftOf(box, travel, window.innerHeight, toastColumnLeft());
}

/** One part of a stack docked at the foot, as it will stand once it has arrived. */
export type StackedPart = {
  /** Whether it is there at all (an open bar, a search or its pill). */
  shown: boolean;
  /** Its height at rest. */
  height: number;
  /** Where its right edge stands, from the left of the window. */
  right: number;
};

/**
 * How much room a stack of docked parts takes where the toasts stand. The parts are listed from
 * the stack's foot up and stand `gap` apart; only those that are shown take a place (one that
 * is gone lets the one above move down into its place). The stack is measured from its parts at
 * rest, so a part still on its way counts where it will stand. The stack as a whole has to
 * stand at the window's foot, as one part does for `liftOf`; then every part that reaches under
 * the toasts' column lifts them above its top.
 */
export function stackLift(
  parts: readonly StackedPart[],
  foot: number,
  gap: number,
  windowHeight: number,
  columnLeft: number,
): number {
  if (foot <= windowHeight - FOOT) return 0;
  let bottom = foot;
  let lift = 0;
  for (const part of parts) {
    if (!part.shown) continue;
    const top = bottom - part.height;
    if (part.right > columnLeft && top < windowHeight) lift = Math.max(lift, windowHeight - top);
    bottom = top - gap;
  }
  return lift;
}

/**
 * Lifts the `Toaster`'s stack above a part that is docked at the foot of the window (a bar of
 * actions, a composer), so a toast never covers it. Call it in the docked part with its element;
 * the stack rises by itself while the part is there and comes back down when it leaves, and
 * with several docked parts the tallest decides. `ActionBar` already does this.
 *
 * It only lifts while the part really stands at the window's foot and under the toasts' column:
 * a sticky bar further up the page, or a narrow bar in the middle of a wide window, moves
 * nothing. `active` is whether the part is there at all (an open bar). `measureLift` measures a
 * part made of several boxes (a `DockStack`): it returns the room taken, as `liftOf` does.
 */
export function useToasterLift(
  ref: RefObject<HTMLElement | null>,
  active = true,
  measureLift: (element: HTMLElement) => number = measureDocked,
): void {
  useEffect(() => {
    const element = ref.current;
    if (!element || !active) return;
    const key = Symbol("docked");
    let frame = 0;
    /** Transitions of the part's own height still running: it is measured on every frame. */
    let growing = 0;
    const update = () => {
      frame = 0;
      setLift(key, measureLift(element));
      if (growing > 0) frame = requestAnimationFrame(update);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    const grows = (event: TransitionEvent) => event.propertyName === "height";
    const started = (event: TransitionEvent) => {
      if (!grows(event)) return;
      growing += 1;
      schedule();
    };
    const ended = (event: TransitionEvent) => {
      if (grows(event)) growing = Math.max(0, growing - 1);
      schedule();
    };
    update();
    // A size observer would be the obvious watch, but a `Grow` inside the part sizes its box
    // from inside one, and a second one around it ends each change in an undelivered
    // notification. What changes a docked part's box is listened for instead.
    element.addEventListener("transitionrun", started);
    element.addEventListener("transitionend", ended);
    element.addEventListener("transitioncancel", ended);
    window.addEventListener("resize", schedule);
    // Capturing, so the scrolling of a box around a sticky part is heard as well.
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("transitionrun", started);
      element.removeEventListener("transitionend", ended);
      element.removeEventListener("transitioncancel", ended);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, { capture: true });
      setLift(key, 0);
    };
  }, [ref, active, measureLift]);
}
