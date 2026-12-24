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
 *
 * With `variant="cards"` a card's words are measured too, since they are never cut: a row has no
 * room either where the longest word of a label or of its second line is wider than its card.
 * Before the cards give their row up they come closer to what they hold (`data-closer`).
 * What stands one under the other then is measured once more, for `data-tight`: whether words,
 * figure and change have room beside each other, or the change goes under the figure, which it also
 * does where the names win at least what the list grows by; and if a word has no room even then,
 * for `data-narrow`: the words on the card's whole width.
 */

/** One tab as it would stand in the row: the width of its column, of its figure, of its change. */
export type TabRoom = {
  /** The column the figure and its change stand in: the tab without its padding and mark. */
  column: number;
  /** The figure on its one line. */
  value: number;
  /** How it moved, on one line; 0 where the tab has no change. */
  change: number;
  /** The longest word of its label and second line, on a card; elsewhere they may be cut. */
  word?: number;
};

/** Boxes are laid out on fractions of a pixel: half of one over is not yet a cut. */
const SLACK = 0.5;

/** Whether any figure, change or word of the row is wider than its column. */
export function overflows(tabs: readonly TabRoom[]): boolean {
  return tabs.some(
    ({ column, value, change, word = 0 }) => Math.max(value, change, word) > column + SLACK,
  );
}

/** The width of the first element `selector` finds in `tab`, 0 without one. */
function widthOf(tab: Element, selector: string): number {
  return tab.querySelector(selector)?.getBoundingClientRect().width ?? 0;
}

/** Whether each figure of `list` stands on a card of its own (`variant="cards"`). */
const isCards = (list: HTMLElement) => list.dataset.variant === "cards";

/** The tabs of `list`, in the page's order. */
const tabsOf = (list: HTMLElement) => [
  ...list.querySelectorAll<HTMLElement>('[data-slot="stat-tab"]'),
];

/** What `read` finds while each change stands on one line and each word of a card on its own. */
function measuring<T>(list: HTMLElement, read: () => T): T {
  list.dataset.measuring = "";
  const found = read();
  delete list.dataset.measuring;
  return found;
}

/** The longest word of a card's label and of its second line, while the list measures. */
const wordOf = (tab: Element) =>
  Math.max(
    widthOf(tab, '[data-slot="stat-tab-label"]'),
    widthOf(tab, '[data-slot="stat-tab-description"]'),
  );

/**
 * The tabs of `list` as they would stand in the layout its classes give it, without
 * `data-squeezed` and with each change on one line. Leaves `data-squeezed` off.
 */
function measureRooms(list: HTMLElement): TabRoom[] {
  delete list.dataset.squeezed;
  const cards = isCards(list);
  return measuring(list, () =>
    tabsOf(list).map((tab): TabRoom => ({
      // The label stretches across the column; it may be cut, so it is not measured itself. On
      // a card the box round both lines does.
      column: widthOf(tab, `[data-slot="stat-tab-${cards ? "words" : "label"}"]`),
      value: widthOf(tab, '[data-slot="stat-tab-value"]'),
      change: widthOf(tab, '[data-slot="stat-tab-change"]'),
      word: cards ? wordOf(tab) : undefined,
    })),
  );
}

/**
 * How close the cards of a row come to what they hold, step by step, before they give the row up:
 * from the 20px they keep at their sides to 16, then to 12.
 */
const CLOSER = ["some", "most"] as const;

/** Whether the row has no room for its figures; cards first come as close as that takes. */
function squeezedRow(list: HTMLElement): boolean {
  if (!overflows(measureRooms(list))) return false;
  if (isCards(list)) {
    for (const step of CLOSER) {
      list.dataset.closer = step;
      if (!overflows(measureRooms(list))) return false;
    }
    delete list.dataset.closer;
  }
  return true;
}

/** How high all cards of a list are together, and the names on them, in px. */
export type Heights = { cards: number; names: number };

/**
 * Whether a change goes under its figure where it has room beside it too: the names have to win
 * lines by it, and the list may not grow by more than they win. So one long name does not make
 * every card higher.
 */
export function winsLines(beside: Heights, under: Heights): boolean {
  const won = beside.names - under.names;
  return won > SLACK && under.cards - beside.cards <= won + SLACK;
}

function heightsOf(list: HTMLElement): Heights {
  const heights = { cards: 0, names: 0 };
  for (const tab of tabsOf(list)) {
    heights.cards += tab.getBoundingClientRect().height;
    heights.names +=
      tab.querySelector('[data-slot="stat-tab-words"]')?.getBoundingClientRect().height ?? 0;
  }
  return heights;
}

/**
 * Whether the cards of `list`, one under the other, have no room for their words, their figure
 * and their change beside each other: the three columns reach past the list, or leave the words
 * less than the longest of them.
 */
function tightRows(list: HTMLElement): boolean {
  return measuring(list, () => {
    const width = list.getBoundingClientRect().width;
    return tabsOf(list).some(
      (tab) =>
        tab.getBoundingClientRect().width > width + SLACK ||
        wordOf(tab) > widthOf(tab, '[data-slot="stat-tab-words"]') + SLACK,
    );
  });
}

/**
 * A box's size as Base UI reads it: its computed width and height, or whole pixels where those
 * disagree with its layout (`getCssDimensions`).
 */
function cssSize(element: HTMLElement): { width: number; height: number } {
  const css = getComputedStyle(element);
  const width = parseFloat(css.width) || 0;
  const height = parseFloat(css.height) || 0;
  if (Math.round(width) !== element.offsetWidth || Math.round(height) !== element.offsetHeight) {
    return { width: element.offsetWidth, height: element.offsetHeight };
  }
  return { width, height };
}

/**
 * Where Base UI's `Tabs.Indicator` places itself on `tab`: the six `--active-tab-*` properties
 * it writes, worked out as it works them out, to the fraction of a pixel. React writes a
 * property again only where Base UI's value changes, so a place rounded here could otherwise
 * stay (a tab as tall two abreast as in a row keeps its height). The tab stands right in the
 * list, which is its offset parent, and no transform of its own moves it.
 */
function highlightPlace(list: HTMLElement, tab: HTMLElement): Record<string, string> {
  const size = cssSize(tab);
  const listSize = cssSize(list);
  const tabBox = tab.getBoundingClientRect();
  const listBox = list.getBoundingClientRect();
  const scaleX = listSize.width > 0 ? listBox.width / listSize.width : 1;
  const scaleY = listSize.height > 0 ? listBox.height / listSize.height : 1;
  const boxLeft = (tabBox.left - listBox.left) / scaleX + list.scrollLeft - list.clientLeft;
  const boxTop = (tabBox.top - listBox.top) / scaleY + list.scrollTop - list.clientTop;
  // The layout's offsets are whole pixels but immune to transforms; the box's are exact where
  // they agree with them, up to the rounding (Base UI allows 2px).
  const exact = Math.abs(boxLeft - tab.offsetLeft) <= 2 && Math.abs(boxTop - tab.offsetTop) <= 2;
  const left = exact ? boxLeft : tab.offsetLeft;
  const top = exact ? boxTop : tab.offsetTop;
  return {
    "--active-tab-left": `${left}px`,
    "--active-tab-right": `${list.scrollWidth - left - size.width}px`,
    "--active-tab-top": `${top}px`,
    "--active-tab-bottom": `${list.scrollHeight - top - size.height}px`,
    "--active-tab-width": `${size.width}px`,
    "--active-tab-height": `${size.height}px`,
  };
}

/**
 * Puts the highlight on the chosen tab at once, without its glide, when the list goes two
 * abreast for want of room or back. Base UI places it from the same box, but only once it has
 * rendered again, a frame or more after the tabs moved: until then it would stand where the
 * chosen tab was, outside a card that has just narrowed, and then glide across the other figures
 * as if another had been chosen. Only a choice travels; this change of layout does not (as the
 * `SegmentedControl`'s thumb). The layout's own steps (a window crossing 40rem, a card crossing
 * `@lg`) are Base UI's alone and glide as they always did; on cards the list calls this for every
 * new width of its own, since an outline that ran after its card would stand across it.
 */
export function seatStatTabs(list: HTMLElement): void {
  const highlight = list.querySelector<HTMLElement>('[data-slot="stat-tabs-indicator"]');
  const chosen = list.querySelector<HTMLElement>('[data-slot="stat-tab"][data-active]');
  if (!highlight || !chosen) return;
  highlight.style.transition = "none";
  for (const [name, value] of Object.entries(highlightPlace(list, chosen))) {
    highlight.style.setProperty(name, value);
  }
  // Read, so the new place is taken while nothing transitions; then the glide is back.
  void getComputedStyle(highlight).translate;
  highlight.style.removeProperty("transition");
}

/**
 * Measures `list` in the layout its classes give it and sets `data-squeezed` where a figure or a
 * change would not fit; on cards `data-closer` where closer ones still fit in the row, and where
 * they stand one under the other `data-tight` or `data-narrow`. The attributes are written straight
 * on the element, never rendered, so a resize does not render the list; the
 * layouts in between are never painted, as nothing is drawn before the function returns. Where
 * the list goes two abreast or back, the highlight goes with the chosen tab in the same frame.
 */
export function fitStatTabs(list: HTMLElement): void {
  const layout = () => {
    const { squeezed, closer, tight, narrow } = list.dataset;
    return `${squeezed} ${closer} ${tight} ${narrow}`;
  };
  const was = layout();
  for (const each of ["squeezed", "closer", "tight", "narrow"]) delete list.dataset[each];
  // Cards one under the other share a row with nobody. One row is a grid that flows in columns,
  // whichever of the classes made it one.
  const stacked = () => isCards(list) && !getComputedStyle(list).gridAutoFlow.startsWith("column");
  if (!stacked() && squeezedRow(list)) list.dataset.squeezed = "";
  if (stacked()) {
    const isTight = tightRows(list);
    const beside = heightsOf(list);
    list.dataset.tight = "";
    if (tightRows(list)) {
      delete list.dataset.tight;
      if (isTight) list.dataset.narrow = "";
    } else if (!isTight && !winsLines(beside, heightsOf(list))) {
      delete list.dataset.tight;
    }
  }
  if (layout() !== was) seatStatTabs(list);
}
