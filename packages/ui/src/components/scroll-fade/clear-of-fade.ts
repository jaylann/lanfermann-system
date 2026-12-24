/** Where a box or a control in it begins and ends along the page, in px. */
type Span = { left: number; right: number };

/**
 * How far a box has to scroll, in px to the right, for `control` to stand clear of `pad` at either
 * edge of `box`: 0 where it does, and where there is no room for the whole of it, so a wide row
 * or a table that takes the focus itself stays where the browser put it.
 */
export function wayClear(control: Span, box: Span, pad: Span): number {
  const from = box.left + pad.left;
  const to = box.right - pad.right;
  if (control.right - control.left > to - from) return 0;
  if (control.left < from) return control.left - from;
  return Math.max(0, control.right - to);
}

/** Whether `control` scrolls with `box`: not in a box of its own in between, and not pinned. */
function scrollsWith(control: Element, box: HTMLElement): boolean {
  for (let part: Element | null = control; part !== box; part = part.parentElement) {
    if (!part) return false;
    const { position, overflowX } = getComputedStyle(part);
    if (position === "sticky" || position === "fixed") return false;
    if (part !== control && (overflowX === "auto" || overflowX === "scroll")) return false;
  }
  return true;
}

/**
 * Scrolls `box` sideways until the control the keyboard has just reached stands clear of its fade.
 * The browser leaves one where it is once any part of it shows, so its ring would run out in the
 * mask. Never for a press: the control would leave the pointer before the click. `box` says how
 * deep its fade is with `scroll-padding` (scroll-fade.css). Returns what stops it.
 */
export function keepFocusClear(box: HTMLElement): () => void {
  let pressed = false;
  let frame = 0;
  const press = () => {
    pressed = true;
  };
  const release = () => {
    pressed = false;
  };
  const focused = ({ target }: FocusEvent) => {
    cancelAnimationFrame(frame);
    if (pressed || !(target instanceof Element) || target === box) return;
    // In the next frame: the browser has done its own scrolling by then.
    frame = requestAnimationFrame(() => {
      if (!target.matches(":focus-visible") || !scrollsWith(target, box)) return;
      const { scrollPaddingLeft, scrollPaddingRight } = getComputedStyle(box);
      const left = wayClear(target.getBoundingClientRect(), box.getBoundingClientRect(), {
        left: parseFloat(scrollPaddingLeft) || 0,
        right: parseFloat(scrollPaddingRight) || 0,
      });
      if (Math.abs(left) > 1) box.scrollBy({ left });
    });
  };
  const page = box.ownerDocument;
  page.addEventListener("pointerdown", press, true);
  page.addEventListener("pointerup", release, true);
  page.addEventListener("pointercancel", release, true);
  box.addEventListener("focusin", focused);
  return () => {
    cancelAnimationFrame(frame);
    page.removeEventListener("pointerdown", press, true);
    page.removeEventListener("pointerup", release, true);
    page.removeEventListener("pointercancel", release, true);
    box.removeEventListener("focusin", focused);
  };
}
