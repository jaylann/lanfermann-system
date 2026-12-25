/**
 * How every floating sheet (menu, select, popover, tooltip) enters and leaves. Base UI sets
 * `data-starting-style` for the first frame and `data-ending-style` while closing, and keeps the
 * popup mounted until its transition has finished.
 *
 * The sheet grows out of its trigger (`--transform-origin`) on `settle` and leaves on the shorter
 * `leave`, without travel. `data-instant` (opened by a key, moving between neighbouring
 * triggers) skips the animation altogether, except `data-instant="dismiss"`: Base UI sets it on
 * a close by Escape, and a `Popover`, a `Menu` and the date fields' sheets fade on `leave` then
 * like every other close, as a `Select`, which never sets it, always did. A `Tooltip` and a
 * `HoverCard` add `popupInstant`: they keep vanishing at once on Escape and on a press of their
 * trigger, where Base UI marks the close `dismiss` too.
 */
export const popupMotion = [
  "origin-(--transform-origin) transition-[opacity,scale] spring-settle",
  "data-starting-style:scale-(--motion-enter-scale) data-starting-style:opacity-0",
  "data-ending-style:opacity-0 data-ending-style:spring-leave",
  "data-instant:not-data-[instant=dismiss]:transition-none",
].join(" ");

/** Every `data-instant` skips the animation, `dismiss` too: for `Tooltip` and `HoverCard`. */
export const popupInstant = "data-instant:transition-none";

/**
 * On the positioner of a sheet that keeps to its room: as tall as the room on its side at most (Base
 * UI's `--available-height`, between the trigger and the window's edge). It stands here and not on the
 * popup, whose own `max-h-80` would take its place in a window that is lower than that.
 */
export const sheetRoom = "flex max-h-(--available-height) flex-col";

/** On its popup: the fade of a `ScrollFade` and its quiet bar, by the edges `SheetGround` watches. */
export const sheetFades = { "data-scroll-fade": "y", "data-scroll-bar": "quiet" } as const;

/**
 * And the popup's classes. It scrolls only while it goes on (`data-overflow`): a sheet that fits cuts
 * nothing that reaches over its edge, a ring or a badge. In a column that is as high as it may be
 * (`data-capped`) only a part that scrolls by itself, or says so (`min-h-0`), gives way; a card that clips
 * would lose what it holds. Where that is not enough, or leaves a list less than two rows, the sheet
 * scrolls, and such a part gets its height back too. `:where`, so that any class on the part itself wins.
 */
export const sheetScrolls = [
  "peer/sheet relative min-h-0 data-overflow:overflow-x-clip data-overflow:overflow-y-auto data-overflow:overscroll-contain",
  "data-capped:[:where(&>:not([data-scroll-fade=y],.overflow-y-auto,.overflow-auto,.overflow-y-scroll,.overflow-scroll,.min-h-0))]:shrink-0",
  "data-capped:data-overflow:[:where(&>*)]:shrink-0",
].join(" ");

/**
 * What `SheetGround` draws: the face of a sheet, and `popupMotion` by the popup's own states, so that
 * the two enter and leave as one. A test holds the two lists together.
 */
export const sheetGround = [
  "pointer-events-none invisible absolute inset-0 -z-10 rounded-xl bg-sheet depth-floating",
  "peer-data-overflow/sheet:visible",
  "peer-focus-visible/sheet:outline-2 peer-focus-visible/sheet:outline-offset-2 peer-focus-visible/sheet:outline-accent",
  "origin-(--transform-origin) transition-[opacity,scale] spring-settle",
  "peer-data-starting-style/sheet:scale-(--motion-enter-scale) peer-data-starting-style/sheet:opacity-0",
  "peer-data-ending-style/sheet:opacity-0 peer-data-ending-style/sheet:spring-leave",
  "peer-data-instant/sheet:peer-not-data-[instant=dismiss]/sheet:transition-none",
  // A `Select` laid over its trigger appears in place.
  "peer-data-[side=none]/sheet:transition-none",
].join(" ");

/** The face of a sheet that holds a list (menu, select): 4px of padding around its rows. */
// `outline-hidden`, not `outline-none`: it keeps an outline for forced-colours mode.
export const listSheet = "rounded-xl bg-sheet p-1 text-fg depth-floating outline-hidden";

/**
 * A menu's sheet is never taller than the room on its side (Base UI's `--available-height`,
 * between the trigger and the window's edge): a long menu over a toolbar low in the window
 * scrolls inside the sheet instead of leaving the window at its top, where its first rows could
 * not be reached. The focused row is scrolled into view, clear of the padding.
 */
export const listSheetFits =
  "max-h-(--available-height) scroll-py-1 overflow-y-auto overscroll-contain";

/**
 * The keycaps in a highlighted row (a `Kbd`: a menu row's `shortcut`, the enter hint of a
 * `SearchDock` row), in forced colours. The row paints its own colours there
 * (`forced-color-adjust: none`, which its children inherit), so a cap kept its authored face,
 * gloss and shadow while its letter turned HighlightText: a blank white box in the light
 * palette. The cap gives up all three and keeps an edge in the row's text colour, so it is still
 * a key. Each class is written out whole: Tailwind finds classes by reading this file.
 */
export const listItemKeys = [
  "forced-colors:data-highlighted:**:data-[slot=kbd]:bg-transparent",
  "forced-colors:data-highlighted:**:data-[slot=kbd]:bg-none",
  "forced-colors:data-highlighted:**:data-[slot=kbd]:[box-shadow:none]",
  "forced-colors:data-highlighted:**:data-[slot=kbd]:[outline:1px_solid_currentColor]",
  "forced-colors:data-highlighted:**:data-[slot=kbd]:-outline-offset-1",
].join(" ");

/**
 * A row in such a list. It takes the concentric radius of the sheet. The highlight is instant: it
 * follows the pointer and the arrow keys without lag. The highlight is also the row's focus mark:
 * in a `Select` and a `Combobox` the focus stays on the popup or the field, in a `Menu` the row
 * itself has it. So the row draws no outline (`outline-hidden`, which keeps one for forced
 * colours).
 */
export const listItem = [
  "flex min-h-(--control-item) cursor-default items-center gap-2.5 rounded-[calc(var(--radius-xl)-4px)] px-2.5 py-1 text-control text-fg outline-hidden select-none",
  "data-highlighted:bg-hover",
  // Forced colours drop the wash, so the highlighted row takes the system's selection colours.
  // The browser lays a Canvas backplate behind forced text, which left HighlightText unseen
  // on it, so the highlighted row takes its colours itself, as the calendar's focused day does
  // (`forced-color-adjust: none`), and what stands in it (a detail, a mark) follows its text.
  // There `outline-hidden` is a visible 2px ring on every row at all times; the highlight is
  // what says where the keyboard is, so the ring goes.
  "forced-colors:data-highlighted:bg-[color:Highlight] forced-colors:data-highlighted:text-[color:HighlightText] forced-colors:data-highlighted:[forced-color-adjust:none] forced-colors:data-highlighted:**:text-inherit!",
  "forced-colors:outline-0",
  listItemKeys,
  "data-disabled:text-on-disabled",
].join(" ");

/** The symbol before a row's words: muted, darker in the row's highlight, grey when disabled. */
export const listItemIcon =
  "text-fg-muted group-data-disabled:text-on-disabled group-data-highlighted:text-fg";

/**
 * A long list that scrolls inside its sheet: at most 20rem tall and never past the window's edge
 * (Base UI's `--available-height`); the focused row is scrolled into view, the scroll padding
 * keeps it off the edge, and the page behind does not scroll on when the list ends. The first
 * row under a group's label keeps the label's height above it, so the label comes into view
 * with it: `scroll-mt-8` is 32px, the height of `listGroupLabel` below (8px above, a 20px line
 * of `text-sm`, 4px under). Change the two together.
 */
export const listScroll = [
  "max-h-[min(20rem,calc(var(--available-height)-0.5rem))] scroll-py-1 overflow-y-auto overscroll-contain",
  "[&_[data-slot$=group-label]+*]:scroll-mt-8",
].join(" ");

export const listGroupLabel = "px-2.5 pt-2 pb-1 text-sm text-fg-muted";

export const listSeparator = "mx-2.5 my-1 h-px bg-hairline forced-colors:bg-[color:GrayText]";

/**
 * The second, quieter fact of a row (a price, a place, a code), pushed to the right edge with
 * tabular digits so it lines up from row to row. It never shrinks: the label gives way.
 */
export const listItemDetail = "ml-auto shrink-0 pl-3 whitespace-nowrap text-fg-muted tabular-nums";
