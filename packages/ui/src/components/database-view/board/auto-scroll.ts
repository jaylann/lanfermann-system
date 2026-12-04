/**
 * How a board scrolls by itself while a card is carried towards its edge: faster the deeper the
 * hand reaches into the band along the edge, starting gently, and never past the end.
 */

/** The band along an edge in which the hand scrolls, in px: an eighth of the extent, 40 to 96. */
export function edgeBand(extent: number, coarse: boolean): number {
  return Math.max(coarse ? 56 : 40, Math.min(96, extent * 0.12));
}

/** The fastest it scrolls, in px/s: two and a half extents a second, 800 to 2400. */
export function edgeMax(extent: number): number {
  return Math.max(800, Math.min(2400, extent * 2.5));
}

/**
 * How fast to scroll, in px/s, for a hand at `at` between the edges `start` and `end`: negative
 * towards the start, 0 outside both bands. The speed grows with the square of the depth, so the
 * band's outer half barely moves and its inner half carries; past the edge it is full.
 */
export function edgeSpeed(
  at: number,
  start: number,
  end: number,
  band: number,
  max: number,
): number {
  if (band <= 0 || end - start <= band * 2) return 0;
  if (at < start + band) {
    const depth = Math.min(1, (start + band - at) / band);
    return -max * depth * depth;
  }
  if (at > end - band) {
    const depth = Math.min(1, (at - (end - band)) / band);
    return max * depth * depth;
  }
  return 0;
}

/** How much of its speed a scroll has after the hand has been in the band for `ms`: a quarter, rising to all over 300ms. */
export function ramp(ms: number): number {
  const t = Math.max(0, Math.min(1, ms / 300));
  return 0.25 + 0.75 * t * t * (3 - 2 * t);
}

/**
 * The px to scroll in a frame of `seconds` at `speed`, kept within what is left to scroll
 * (`before` px towards the start, `after` towards the end). A long frame does not leap.
 */
export function stepScroll(speed: number, seconds: number, before: number, after: number): number {
  const step = speed * Math.min(seconds, 1 / 30);
  return Math.max(-before, Math.min(after, step));
}

/** The nearest box above `element` that scrolls up and down, else the page. */
export function scrollParentY(element: HTMLElement): HTMLElement {
  let parent = element.parentElement;
  while (parent && parent !== document.body) {
    const { overflowY } = getComputedStyle(parent);
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}
