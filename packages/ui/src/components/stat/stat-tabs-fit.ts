/**
 * Whether the figures of a `StatTabsList` have room in the layout its classes give them (one row
 * from a width of window or card), and `data-squeezed` on the list where they have not.
 *
 * CSS alone cannot tell: the list may not be a size container (it has to keep taking its figures'
 * width beside something else, in a box that sizes to its content), and a threshold written in
 * CSS knows nothing of how wide the figures are. So the row is measured as it would stand: the
 * list is laid out without `data-squeezed`, each change on one line (`data-measuring`), and every
 * figure and change is compared with the column it stands in. The answer depends only on that
 * layout, never on the one shown at the moment, so the list cannot swing between the two.
 */

/** One tab as it would stand in the row: the width of its column, of its figure, of its change. */
export type TabRoom = {
  /** The column the figure and its change stand in: the tab without its padding and mark. */
  column: number;
  /** The figure on its one line. */
  value: number;
  /** How it moved, on one line; 0 where the tab has no change. */
  change: number;
};

/** Boxes are laid out on fractions of a pixel: half of one over is not yet a cut. */
const SLACK = 0.5;

/** Whether any figure or change of the row is wider than its column. */
export function overflows(tabs: readonly TabRoom[]): boolean {
  return tabs.some(({ column, value, change }) => Math.max(value, change) > column + SLACK);
}

/** The width of the first element `selector` finds in `tab`, 0 without one. */
function widthOf(tab: Element, selector: string): number {
  return tab.querySelector(selector)?.getBoundingClientRect().width ?? 0;
}

/**
 * The tabs of `list` as they would stand in the layout its classes give it, without
 * `data-squeezed` and with each change on one line. Leaves `data-squeezed` off.
 */
function measureRooms(list: HTMLElement): TabRoom[] {
  delete list.dataset.squeezed;
  list.dataset.measuring = "";
  const rooms = [...list.querySelectorAll('[data-slot="stat-tab"]')].map((tab): TabRoom => ({
    // The label stretches across the column; it may be cut, so it is not measured itself.
    column: widthOf(tab, '[data-slot="stat-tab-label"]'),
    value: widthOf(tab, '[data-slot="stat-tab-value"]'),
    change: widthOf(tab, '[data-slot="stat-tab-change"]'),
  }));
  delete list.dataset.measuring;
  return rooms;
}

/**
 * Puts the highlight on the chosen tab at once, without its glide. Base UI places it from the
 * same box, but only once it has rendered again, a frame or more after the tabs moved: until
 * then it would stand where the chosen tab was, outside a card that has just narrowed, and then
 * glide across the other figures as if another had been chosen. Only a choice travels; a layout
 * does not (as the `SegmentedControl`'s thumb). Base UI's next render writes the same place.
 */
function placeHighlight(list: HTMLElement): void {
  const highlight = list.querySelector<HTMLElement>('[data-slot="stat-tabs-indicator"]');
  const chosen = list.querySelector<HTMLElement>('[data-slot="stat-tab"][data-active]');
  if (!highlight || !chosen) return;
  highlight.style.transition = "none";
  highlight.style.setProperty("--active-tab-left", `${chosen.offsetLeft}px`);
  highlight.style.setProperty("--active-tab-top", `${chosen.offsetTop}px`);
  highlight.style.setProperty("--active-tab-width", `${chosen.offsetWidth}px`);
  highlight.style.setProperty("--active-tab-height", `${chosen.offsetHeight}px`);
  // Read, so the new place is taken while nothing transitions; then the glide is back.
  void getComputedStyle(highlight).translate;
  highlight.style.removeProperty("transition");
}

/**
 * Measures `list` in the layout its classes give it and sets `data-squeezed` where a figure or a
 * change would not fit. Both attributes are written straight on the element, never rendered, so
 * a resize does not render the list; the layouts in between are never painted, as nothing is
 * drawn before the function returns. Where the layout changes, the highlight goes with the chosen
 * tab in the same frame.
 */
export function fitStatTabs(list: HTMLElement): void {
  const was = list.dataset.squeezed !== undefined;
  const squeezed = overflows(measureRooms(list));
  if (squeezed) list.dataset.squeezed = "";
  if (squeezed !== was) placeHighlight(list);
}
