import { zoomOf } from "@/internal/glide";

/** Where a box or a part in it begins and ends along one axis, in px. */
type Span = { from: number; to: number };

/** What becomes of a part larger than the room between the fades: it stays, or shows its start. */
type Large = "stays" | "starts";

/**
 * How far a box has to scroll along one axis, in px, for `part` to stand clear of `pad` at either
 * edge of `box`: 0 where it does.
 */
export function wayClear(part: Span, box: Span, pad: Span, large: Large = "stays"): number {
  const from = box.from + pad.from;
  const to = box.to - pad.to;
  if (part.to - part.from > to - from) return large === "stays" ? 0 : part.from - from;
  if (part.from < from) return part.from - from;
  return Math.max(0, part.to - to);
}

export type KeepInViewOptions = {
  /** How the box moves. Pass `instant` for someone who asked for less motion. */
  behavior?: ScrollBehavior;
  /** How far the part keeps off the edges of a box that has no `scroll-padding`, in px. */
  margin?: number;
  /** The one way the box may move, for one that scrolls a little the other way as well. */
  axis?: "x" | "y";
};

/**
 * Scrolls `box` until `part`, which stands in it, is in sight and clear of the box's fades: for a
 * part that follows something else than the keyboard's focus, such as the line of a transcript that is
 * played or the picture of a filmstrip that is shown. Only the box moves, never the page, and only as
 * far as it has to: a part that is clear stays where it is, and one larger than the room shows its
 * start. How far it keeps off the edges is the box's own `scroll-padding`, which a `ScrollFade` and
 * every other part that fades have.
 */
export function keepInView(
  box: HTMLElement,
  part: Element,
  { behavior = "auto", margin = 0, axis }: KeepInViewOptions = {},
): void {
  const ways = waysClear(box, part, { margin, large: "starts" });
  const [left, top] = [axis === "y" ? 0 : ways.x, axis === "x" ? 0 : ways.y];
  if (Math.abs(left) > 1 || Math.abs(top) > 1) box.scrollBy({ left, top, behavior });
}

/** `wayClear` along both axes, in the box's own px: it may be drawn larger or smaller (`zoomOf`). */
function waysClear(
  box: HTMLElement,
  part: Element,
  { margin = 0, large }: { margin?: number; large?: Large } = {},
): { x: number; y: number } {
  const zoom = zoomOf(box);
  const [outer, inner] = [box.getBoundingClientRect(), part.getBoundingClientRect()];
  const style = getComputedStyle(box);
  const along = (from: "left" | "top", to: "right" | "bottom", start: string, end: string) =>
    wayClear(
      { from: inner[from] / zoom, to: inner[to] / zoom },
      { from: outer[from] / zoom, to: outer[to] / zoom },
      { from: parseFloat(start) || margin, to: parseFloat(end) || margin },
      large,
    );
  return {
    x: along("left", "right", style.scrollPaddingLeft, style.scrollPaddingRight),
    y: along("top", "bottom", style.scrollPaddingTop, style.scrollPaddingBottom),
  };
}

/**
 * Whether `control` moves sideways with `box`: it is in no box of its own with more to scroll that way,
 * and nothing around it is pinned to a side. A header that sticks to the top still moves sideways.
 */
function scrollsWith(control: Element, box: HTMLElement): boolean {
  for (let part: Element | null = control; part !== box; part = part.parentElement) {
    if (!part) return false;
    const { position, overflowX, left, right } = getComputedStyle(part);
    if (position === "fixed") return false;
    if (position === "sticky" && !(left === "auto" && right === "auto")) return false;
    // A box that scrolls up and down only computes to `auto` sideways too, with nothing to scroll.
    if (part !== control && (overflowX === "auto" || overflowX === "scroll")) {
      if (part.scrollWidth > part.clientWidth) return false;
    }
  }
  return true;
}

/**
 * Scrolls `box` sideways until the control the keyboard has just reached stands clear of its fade.
 * The browser leaves one where it is once any part of it shows, so its ring would run out in the
 * mask. Never while a pointer is down: the control would leave it before the click. A box that brings
 * the focus into view itself says so with `data-scroll-focus="own"`. Returns what stops it.
 */
export function keepFocusClear(box: HTMLElement): () => void {
  let pressed = false;
  let frame = 0;
  const press = () => {
    pressed = true;
  };
  // A key as well: the system's menu keeps the `pointerup` of the right click that opened it.
  const release = () => {
    pressed = false;
  };
  const focused = ({ target }: FocusEvent) => {
    cancelAnimationFrame(frame);
    if (pressed || !(target instanceof Element) || target === box) return;
    if (box.dataset.scrollFocus === "own") return;
    // In the next frame: the browser has done its own scrolling by then.
    frame = requestAnimationFrame(() => {
      if (!target.matches(":focus-visible") || !scrollsWith(target, box)) return;
      const { x } = waysClear(box, target);
      if (Math.abs(x) > 1) box.scrollBy({ left: x });
    });
  };
  const page = box.ownerDocument;
  const releases = ["pointerup", "pointercancel", "keydown"] as const;
  page.addEventListener("pointerdown", press, true);
  for (const type of releases) page.addEventListener(type, release, true);
  box.addEventListener("focusin", focused);
  return () => {
    cancelAnimationFrame(frame);
    page.removeEventListener("pointerdown", press, true);
    for (const type of releases) page.removeEventListener(type, release, true);
    box.removeEventListener("focusin", focused);
  };
}
