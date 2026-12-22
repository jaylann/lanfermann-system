import { zoomOf } from "@/internal/glide";

/** How far a part keeps off the edge it is scrolled to: past the fade (scroll-fade.css), in px. */
const REVEAL_MARGIN = 40;

/**
 * Brings `part` into sight in `row`, the box it scrolls sideways in, clear of the row's fading
 * edges. Only the row moves, never the page. One that is wider than the room shows its start.
 */
export function revealInRow(row: HTMLElement, part: HTMLElement, behavior: ScrollBehavior): void {
  if (row.scrollWidth <= row.clientWidth) return;
  const zoom = zoomOf(row);
  const from = row.getBoundingClientRect().left;
  const box = part.getBoundingClientRect();
  const before = (box.left - from) / zoom - REVEAL_MARGIN;
  const beyond = (box.right - from) / zoom + REVEAL_MARGIN - row.clientWidth;
  if (before < 0) row.scrollBy({ left: before, behavior });
  else if (beyond > 0) row.scrollBy({ left: Math.min(beyond, before), behavior });
}
