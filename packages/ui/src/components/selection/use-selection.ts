"use client";

import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type RefCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { plainPress } from "@/internal/link-click";

/** `list`: one item under another. `grid`: items in rows and columns, as a `FileGrid` lays them. */
export type SelectionLayout = "list" | "grid";

/** Where an item stands on screen, for moving up and down a grid. */
export type ItemBox = { id: string; top: number; bottom: number; left: number; right: number };

/** A row of a grid is told by its top; items in it stand within this far of each other. */
const SAME_ROW = 2;

/**
 * The item above or below another in a grid, by where they stand: in the nearest row past its
 * own, the item whose middle is closest to its middle (the first of two as close). This moves
 * by the columns the grid really has, also across sections that start rows of their own and
 * rows of shorter tiles. `null` where there is no row that way.
 */
export function itemAcross(
  boxes: readonly ItemBox[],
  from: string,
  direction: "up" | "down",
): string | null {
  const start = boxes.find((box) => box.id === from);
  if (!start) return null;
  const beyond = boxes.filter((box) =>
    direction === "down" ? box.top >= start.bottom - 1 : box.bottom <= start.top + 1,
  );
  if (beyond.length === 0) return null;
  const edge =
    direction === "down"
      ? Math.min(...beyond.map((box) => box.top))
      : Math.max(...beyond.map((box) => box.top));
  const middle = (box: ItemBox) => (box.left + box.right) / 2;
  let best: ItemBox | null = null;
  for (const box of beyond) {
    if (Math.abs(box.top - edge) > SAME_ROW) continue;
    if (!best || Math.abs(middle(box) - middle(start)) < Math.abs(middle(best) - middle(start))) {
      best = box;
    }
  }
  return best?.id ?? null;
}

/**
 * The item beside another in a layout of columns (a board), by where they stand: in the nearest
 * column past its own, the item whose middle is closest to its middle in height (the first of
 * two as close). `null` where there is no column that way. A `useSelection` that is given it as
 * `beside` moves left and right by columns instead of through the order of the ids.
 */
export function itemBeside(
  boxes: readonly ItemBox[],
  from: string,
  direction: "left" | "right",
): string | null {
  const start = boxes.find((box) => box.id === from);
  if (!start) return null;
  const beyond = boxes.filter((box) =>
    direction === "right" ? box.left >= start.right - 1 : box.right <= start.left + 1,
  );
  if (beyond.length === 0) return null;
  const edge =
    direction === "right"
      ? Math.min(...beyond.map((box) => box.left))
      : Math.max(...beyond.map((box) => box.left));
  const middle = (box: ItemBox) => (box.top + box.bottom) / 2;
  let best: ItemBox | null = null;
  for (const box of beyond) {
    if (Math.abs(box.left - edge) > SAME_ROW) continue;
    if (!best || Math.abs(middle(box) - middle(start)) < Math.abs(middle(best) - middle(start))) {
      best = box;
    }
  }
  return best?.id ?? null;
}

/** The ids from one to another, both included, in the order they are shown. */
export function rangeOf(ids: readonly string[], from: string, to: string): string[] {
  const a = ids.indexOf(from);
  const b = ids.indexOf(to);
  if (a === -1 || b === -1) return b === -1 ? [] : [to];
  return ids.slice(Math.min(a, b), Math.max(a, b) + 1);
}

/**
 * What is chosen with the run from one id to another added to it, in the order shown: a run in
 * `browse` mode only ever adds. Ids no longer in `ids` drop out.
 */
export function withRun(
  ids: readonly string[],
  chosen: Iterable<string>,
  from: string,
  to: string,
): string[] {
  const next = new Set(chosen);
  for (const id of rangeOf(ids, from, to)) next.add(id);
  return ids.filter((id) => next.has(id));
}

/**
 * Where the focus goes when the item that held it has left the list: the item that now stands
 * in its place (the first after it in `before` that is still `here`), else the nearest before it
 * that is still here. `null` when none is left, or when the item was not in `before`.
 */
export function neighbourOf(
  before: readonly string[],
  here: ReadonlySet<string>,
  id: string,
): string | null {
  const index = before.indexOf(id);
  if (index === -1) return null;
  return (
    before.slice(index + 1).find((other) => here.has(other)) ??
    before.slice(0, index).findLast((other) => here.has(other)) ??
    null
  );
}

/** What a press inside an item does itself, so the item does not choose on it. */
const OWN_CONTROLS =
  "button, a[href], input, select, textarea, [role='menuitem'], [contenteditable]";

/** The selection's mark on an item: a press on it adds or takes away that item. */
const MARK = "[data-selection-toggle]";

/**
 * An item's whole face as a link (its address, for a new tab): a plain click on it is the item's,
 * one with a key held or another button is the link's.
 */
const FACE_LINK = "[data-selection-link]";

/** What `whoseClick` reads of a click on an item: a React `MouseEvent<HTMLElement>` is one. */
export type ItemClick = Pick<
  MouseEvent,
  "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "button"
> & {
  /** What was pressed; only an `Element` is read. */
  target: unknown;
  /** The item that hears the click. */
  currentTarget: { contains: (other: Element) => boolean };
};

/**
 * Whose a click on an item is: `leave` when it is not the item's, `open` when it opens the item,
 * `choose` when the selection takes it. A click inside one of the item's own controls (a key, a
 * link, a field, a menu's row) is the control's, and so is one React bubbles up from outside the
 * item: out of a menu or a dialog the item opened, which stands in a portal. Where the item's whole
 * face is a link (`data-selection-link`), a plain click on it is the item's. A plain click (no
 * key held, the main button) not on the item's mark opens it where it `opens`; any other click
 * chooses.
 */
export function whoseClick(click: ItemClick, opens: boolean): "leave" | "open" | "choose" {
  const { target, currentTarget } = click;
  if (!(target instanceof Element) || !currentTarget.contains(target)) return "leave";
  const plain = plainPress(click);
  const control = target.closest(OWN_CONTROLS);
  if (control && control !== currentTarget && currentTarget.contains(control)) {
    if (!plain || control !== target.closest(FACE_LINK)) return "leave";
  }
  return opens && plain && !target.closest(MARK) ? "open" : "choose";
}

/**
 * Whether an item's menu, as it opens, chooses the item alone (`menuProps`): when the item is
 * not chosen already, `whileChoosing` only while something else is, and never on a touch screen,
 * where choosing raises a drawer or a bar that would stand behind the long press's menu.
 */
export function choosesOnOpen({
  chosen,
  anyChosen,
  whileChoosing,
  touch,
}: {
  chosen: boolean;
  anyChosen: boolean;
  whileChoosing: boolean;
  touch: boolean;
}): boolean {
  return !chosen && !touch && (!whileChoosing || anyChosen);
}

/**
 * Whether the focus stands where no key reaches it: on the page's body, or on something taken
 * out of the page or made inert (a live list's row while it fades out).
 */
const focusLost = (now: Element | null): boolean =>
  now === null ||
  now === now.ownerDocument.body ||
  !now.isConnected ||
  now.closest("[inert]") !== null;

/** Whether two lists hold the same ids in the same order. */
const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

/**
 * `select` (the default): a list whose rows are chosen as a file manager chooses, the choice
 * following the focus. `browse`: a list or a gallery that is looked through, where a click opens
 * and choosing is something one starts.
 */
export type SelectionMode = "select" | "browse";

export type UseSelectionOptions = {
  /** Every item's id, in the order they are shown. */
  ids: readonly string[];
  /** What is chosen, where the caller keeps it (with `onSelectedChange`). */
  selected?: readonly string[];
  /** What is chosen at first, where the hook keeps it. */
  defaultSelected?: readonly string[];
  /** Called with what is chosen, in the order shown, whenever it changes. */
  onSelectedChange?: (selected: string[]) => void;
  /** How the items stand, which decides what the arrow keys do. */
  layout?: SelectionLayout;
  /**
   * Opens an item: the folder, the file. Called by Enter, by a double click in `select` mode,
   * and by a plain click where one opens (`browse`, `openOnClick`).
   */
  onOpen?: (id: string) => void;
  /** How clicks and arrows choose; see `useSelection`. */
  mode?: SelectionMode;
  /**
   * Whether a plain click on an item (no key held, not on its mark) opens it with `onOpen`
   * instead of choosing it: for every item, or for those the function names (a folder opens, a
   * file is chosen). Read at each click, so it may change from one render to the next: turn it
   * off while a name is being changed. Off by default in `select` mode; on in `browse`, where it
   * opens only while nothing is chosen. A plain click that does not open chooses, as any other.
   */
  openOnClick?: boolean | ((id: string) => boolean);
  /**
   * In a grid, the item above or below another (`itemAcross` by default, which goes by rows).
   * A layout without rows, such as a masonry of columns, brings its own.
   */
  across?: (boxes: readonly ItemBox[], from: string, direction: "up" | "down") => string | null;
  /**
   * In a grid, the item left or right of another; the previous and the next id by default. A
   * layout of columns (a board, whose ids run down one column after another) passes
   * `itemBeside`, and an `across` that stays in the column.
   */
  beside?: (boxes: readonly ItemBox[], from: string, direction: "left" | "right") => string | null;
};

/**
 * What the box around the items takes: a grid that can hold several chosen at once. It also
 * hears where the focus is inside it, so the focus can go to a neighbour when its item leaves.
 */
export type SelectionContainerProps = {
  role: "grid";
  "aria-multiselectable": true;
  onFocus: () => void;
  onBlur: () => void;
};

/** What each item takes, spread on a `FileTile` or a `TableRow` (with `selected` beside it). */
export type SelectionItemProps = {
  ref: RefCallback<HTMLElement>;
  tabIndex: 0 | -1;
  "aria-selected": boolean;
  "data-selection-item": string;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  onDoubleClick: (event: MouseEvent<HTMLElement>) => void;
  onMouseDown: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
};

/** How a press chooses: as a click on the item with these keys held would (`Selection.press`). */
export type SelectionPress = {
  /** As Shift: the run from where the last one began. */
  range?: boolean;
  /** As Cmd or Ctrl, or a press on the item's mark: adds or takes away this one item. */
  toggle?: boolean;
};

/** How an item's menu chooses as it opens (`Selection.menuProps`). */
export type SelectionMenuOptions = {
  /**
   * Only while something else is chosen already: for a list whose plain click opens an item,
   * where a menu alone should not begin a choice.
   */
  whileChoosing?: boolean;
};

/** What the root of an item's `Menu` or `ContextMenu` takes (`Selection.menuProps`). */
export type SelectionMenuProps = {
  onOpenChange: (open: boolean) => void;
  onOpenChangeComplete: (open: boolean) => void;
};

export type Selection = {
  /** What is chosen. Ids no longer in `ids` drop out. */
  selected: ReadonlySet<string>;
  /** The item that holds the keyboard's one stop in the box. */
  active: string | null;
  isSelected: (id: string) => boolean;
  /** Chooses these, and nothing else. A run with Shift then begins at the last of them. */
  select: (ids: readonly string[]) => void;
  toggle: (id: string) => void;
  selectAll: () => void;
  clear: () => void;
  /**
   * A press on an item that does not reach the item's own click: a checkbox of the item's own,
   * whose click stays its own, or a Cmd or Shift click on a link inside it. It chooses as a click
   * on the item with those keys would, in either mode, and moves the focus to the item. It never
   * opens: without a key, in `select` it chooses the item alone, in `browse` it adds or takes
   * it away.
   */
  press: (id: string, how?: SelectionPress) => void;
  /**
   * For the root of an item's `Menu` (the ⋯ key) or `ContextMenu` (the right click): as the menu
   * opens on an item that is not chosen, the item is chosen alone, as a file manager does, so
   * the menu is about what is chosen. It also tells the hook that the menu is the item's, so
   * when an entry takes the item away („In den Papierkorb“) the focus goes from the menu to the
   * item's neighbour, also where the menu stands outside the item. Spread it on the root; a root
   * with an `onOpenChange` or `onOpenChangeComplete` of its own calls this one's from it
   * (`onOpenChange={(open) => { menu.onOpenChange(open); … }}`), since a handler written after
   * the spread replaces it.
   */
  menuProps: (id: string, options?: SelectionMenuOptions) => SelectionMenuProps;
  containerProps: SelectionContainerProps;
  itemProps: (id: string) => SelectionItemProps;
};

/**
 * Choosing several things in a list or a grid, the way a file manager does. A click chooses one
 * item; Cmd or Ctrl and a click adds or takes away one; Shift and a click takes everything from
 * the last one chosen. A press on an item's mark (`data-selection-toggle`) adds or takes away
 * that one, as Cmd does. A double click opens it (`onOpen`). A click inside one of the item's
 * own controls (a key, a link, a field) stays theirs, and so does one that reaches the item from
 * a menu or a dialog it opened, which stands outside it.
 *
 * With `openOnClick` a plain click (no key held, not even Alt, and not on the mark) opens the
 * item instead, for every item or for those the function names; any other click chooses as
 * above (Alt and a click as a click alone), and a double click opens nothing more. Pick it for
 * a list one works in where some items are places to go (a folder among files). Pick
 * `mode="browse"` where the whole list is looked through.
 *
 * The box is one stop for Tab and the arrow keys move through it, the chosen item following:
 * up and down in a list; in a grid also left and right, and up and down by the columns it
 * really has (found from where the items stand). Shift and an arrow takes the way along, Cmd
 * or Ctrl and an arrow moves without choosing, Space adds or takes away the item, Home and End
 * go to the first and last, Cmd or Ctrl and A chooses all, Enter opens, and Escape lets go of
 * what is chosen (and, with nothing chosen, is left to the page: a drawer to close). When the
 * item that has the focus leaves `ids` (moved, deleted), the focus goes to the item that now
 * stands in its place, else to the one before it, so the keys keep working: also in a live list
 * that keeps the item while it fades out, and from the item's own menu (spread `menuProps` on
 * it). Only a focus that left with the item, never one the page has put elsewhere.
 *
 * `mode="browse"` is for a list or a gallery that is looked through, where one click opens: a
 * plain click opens the item (`onOpen`; a link inside the item keeps its own click), and the
 * arrows move the focus only. Choosing begins with Cmd, Ctrl or Alt and a click (Alt is a key
 * held, as on a link, where it saves), a press on the mark, or Space; while anything is chosen
 * every click adds or takes away its item. A double click opens nothing more. Shift adds the
 * run from where the last choice was made to the item, with a click, Space or an arrow (with
 * nothing chosen yet, Shift and a click or Space adds that item, and Shift and an arrow the
 * item left and the one reached). Escape, Cmd or Ctrl and A, and Enter work as in `select`.
 * Switching `mode` lets go of where a press began the last run; `select(ids)` begins one at the
 * last id it is given, which the next switch keeps (a page that begins choosing with `select`
 * switches `mode` with it).
 *
 * Spread `containerProps` on the box (`FileGrid`, `Table`) and `itemProps(id)` on each item,
 * with `selected={isSelected(id)}` beside it, and `menuProps(id)` on an item's menu. Keys
 * pressed in a field inside an item (a name being changed) stay the field's. Pair it with an
 * `ActionBar` for what can be done with the chosen ones. Ids that leave `ids` drop out of what
 * the hook keeps itself, so an item that comes back (restored from the trash) comes back
 * unchosen.
 */
export function useSelection({
  ids,
  selected: controlled,
  defaultSelected = [],
  onSelectedChange,
  layout = "list",
  onOpen,
  mode = "select",
  openOnClick = mode === "browse",
  across = itemAcross,
  beside,
}: UseSelectionOptions): Selection {
  const browse = mode === "browse";
  const [own, setOwn] = useState<readonly string[]>(defaultSelected);
  const present = useMemo(() => new Set(ids), [ids]);
  // Which item had the focus last: it holds the box's one stop.
  const [focused, setFocused] = useState<string | null>(null);
  // What the hook keeps itself loses the ids that left `ids`, while rendering, so they do not
  // come back chosen with the item. Only those that were there and left: a `defaultSelected`
  // given before its items load still applies once they do. An item that held the stop hands it
  // to the one that now stands in its place.
  const [shown, setShown] = useState(ids);
  if (!sameIds(shown, ids)) {
    setShown(ids);
    const gone = new Set(shown.filter((id) => !present.has(id)));
    if (controlled === undefined && own.some((id) => gone.has(id))) {
      setOwn(own.filter((id) => !gone.has(id)));
    }
    if (focused !== null && gone.has(focused)) setFocused(neighbourOf(shown, present, focused));
  }
  const raw = controlled ?? own;
  const selected = useMemo(() => new Set(raw.filter((id) => present.has(id))), [raw, present]);
  // Where Shift takes a run from. A switch of `mode` lets go of it, so a run does not start from
  // an item pressed under the other mode. `given` where `select` put it: a page that begins
  // choosing with `select` ("Auswählen" in a long press's menu) switches `mode` in the same go,
  // so the first switch keeps it, as an anchor like any other, which the next one lets go of.
  const [anchor, setAnchorAt] = useState<{ id: string; given: boolean } | null>(null);
  const [anchorMode, setAnchorMode] = useState(mode);
  if (anchorMode !== mode) {
    setAnchorMode(mode);
    if (anchor !== null) setAnchorAt(anchor.given ? { id: anchor.id, given: false } : null);
  }
  const anchorId = anchor?.id ?? null;
  const setAnchor = (id: string) => setAnchorAt({ id, given: false });
  const elements = useRef(new Map<string, HTMLElement>());
  // Where the focus is, as the items and the box hear it (React's focus events also come from
  // a menu an item opened in a portal): in an item, and anywhere in the box. Neither hears the
  // focus fall when React takes the item away, so after that they still tell where it was.
  const focusItem = useRef<string | null>(null);
  const focusInBox = useRef(false);
  // The item whose menu (`menuProps`) is open or closing, and the last time the focus was
  // handed from an item that left to its neighbour, for that item's menu to make sure of once
  // it has closed.
  const menuOn = useRef<string | null>(null);
  const handedOff = useRef<{ from: string; to: string } | null>(null);

  const active =
    focused !== null && present.has(focused)
      ? focused
      : (ids.find((id) => selected.has(id)) ?? ids[0] ?? null);

  // When the item that held the focus has left, the focus goes to its neighbour, if it left with
  // the item. The item held it when the focus was in it or in a menu of its own, or, with the
  // focus elsewhere in the box (a `ContextMenu` around the item), when it held the box's stop.
  // The focus left with it when it fell to the page's body, or still stands where it can no
  // longer be used: in the item, which a live list keeps (inert) while it fades out, or in its
  // menu, which closes with it. Anywhere else the page has put it, it stays.
  const committed = useRef({ ids, active });
  useLayoutEffect(() => {
    const before = committed.current;
    committed.current = { ids, active };
    if (sameIds(before.ids, ids)) return;
    handedOff.current = null;
    const item = focusItem.current;
    const menu = menuOn.current !== null && !present.has(menuOn.current) ? menuOn.current : null;
    if (menu !== null) menuOn.current = null;
    const held = item ?? menu ?? (focusInBox.current ? before.active : null);
    if (held === null || present.has(held)) return;
    if (item === held) focusItem.current = null;
    const now = document.activeElement;
    const leaving = elements.current.get(held);
    const fell =
      focusLost(now) ||
      (now !== null && leaving?.contains(now) === true) ||
      held === item ||
      (held === menu && (now?.closest("[role='menu']") ?? null) !== null);
    if (!fell) return;
    focusInBox.current = false;
    const next = neighbourOf(before.ids, present, held);
    handedOff.current = next === null ? null : { from: held, to: next };
    if (next !== null) elements.current.get(next)?.focus();
  }, [ids, active, present]);

  const change = (next: Iterable<string>) => {
    const chosen = new Set(next);
    const ordered = ids.filter((id) => chosen.has(id));
    if (controlled === undefined) setOwn(ordered);
    onSelectedChange?.(ordered);
  };
  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setAnchor(id);
    change(next);
  };
  const select = (next: readonly string[]) => {
    const last = next.at(-1);
    setAnchorAt(last === undefined ? null : { id: last, given: true });
    change(next);
  };
  /** Adds the run from one item to another, which becomes where the next run starts. */
  const addRun = (from: string, to: string) => {
    setAnchor(from);
    change(withRun(ids, selected, from, to));
  };
  /** Where a run starts in `browse`: the last choice while anything is chosen and it is still here. */
  const runStart = (): string | null =>
    selected.size > 0 && anchorId !== null && present.has(anchorId) ? anchorId : null;
  const focusOn = (id: string) => {
    setFocused(id);
    elements.current.get(id)?.focus();
  };
  const boxes = (): ItemBox[] =>
    ids.flatMap((id) => {
      const element = elements.current.get(id);
      if (!element) return [];
      const { top, bottom, left, right } = element.getBoundingClientRect();
      return [{ id, top, bottom, left, right }];
    });
  /** Whether a plain click on the item opens it now. */
  const opensOnClick = (id: string): boolean =>
    (typeof openOnClick === "function" ? openOnClick(id) : openOnClick) &&
    // While choosing in `browse`, every click adds or takes away.
    !(browse && selected.size > 0);

  /** The selection's click on an item, with the keys it was made with. */
  const press = (id: string, how: SelectionPress = {}) => {
    if (browse) {
      // Shift adds the run from the last choice, or with no run begun the item alone.
      if (how.range) addRun(runStart() ?? id, id);
      else toggle(id);
    } else if (how.range) {
      // From the last one chosen, or from the item with the focus where nothing was chosen.
      const from = anchorId !== null && present.has(anchorId) ? anchorId : (active ?? id);
      setAnchor(from);
      change(rangeOf(ids, from, id));
    } else if (how.toggle) toggle(id);
    else {
      setAnchor(id);
      change([id]);
    }
    focusOn(id);
  };

  /** Where an arrow, Home or End leads from an item; `null` for any other key. */
  const target = (id: string, key: string): string | null => {
    const index = ids.indexOf(id);
    switch (key) {
      case "ArrowDown":
        return layout === "grid" ? across(boxes(), id, "down") : (ids[index + 1] ?? null);
      case "ArrowUp":
        return layout === "grid" ? across(boxes(), id, "up") : (ids[index - 1] ?? null);
      case "ArrowRight":
        if (layout !== "grid") return null;
        return beside ? beside(boxes(), id, "right") : (ids[index + 1] ?? null);
      case "ArrowLeft":
        if (layout !== "grid") return null;
        return beside ? beside(boxes(), id, "left") : (ids[index - 1] ?? null);
      case "Home":
        return ids[0] ?? null;
      case "End":
        return ids.at(-1) ?? null;
      default:
        return null;
    }
  };

  const onKeyDown = (id: string) => (event: KeyboardEvent<HTMLElement>) => {
    // A key pressed in something inside the item (a field, a key) is that one's.
    if (event.target !== event.currentTarget) return;
    // Alt and a key is the browser's: Alt and the left arrow goes back a page.
    if (event.altKey) return;
    const command = event.metaKey || event.ctrlKey;
    if (event.key === " ") {
      event.preventDefault();
      // In `browse` Shift and Space adds, as Shift and a click does; it never takes away.
      if (browse && event.shiftKey) addRun(runStart() ?? id, id);
      else toggle(id);
      return;
    }
    if (event.key === "Enter") {
      if (!onOpen) return;
      event.preventDefault();
      onOpen(id);
      return;
    }
    if (event.key === "Escape") {
      // With nothing chosen, Escape is the page's: a drawer or a dialog closes.
      if (selected.size === 0) return;
      event.preventDefault();
      event.stopPropagation();
      change([]);
      return;
    }
    if (command && event.key.toLowerCase() === "a") {
      event.preventDefault();
      change(ids);
      return;
    }
    const next = target(id, event.key);
    if (next === null) {
      // At the edge an arrow is still the box's, so the page does not scroll instead.
      if (event.key.startsWith("Arrow")) event.preventDefault();
      return;
    }
    event.preventDefault();
    focusOn(next);
    if (browse) {
      // The arrows only move; Shift adds the way along to what is chosen.
      if (event.shiftKey) addRun(runStart() ?? id, next);
      return;
    }
    if (event.shiftKey) {
      // The range runs from where it began, which stays put while it grows or shrinks.
      const from = anchorId !== null && present.has(anchorId) ? anchorId : id;
      setAnchor(from);
      change(rangeOf(ids, from, next));
    } else if (!command) {
      setAnchor(next);
      change([next]);
    }
  };

  const onClick = (id: string) => (event: MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented) return;
    const turn = whoseClick(event, opensOnClick(id));
    if (turn === "leave") return;
    // The item answers in the place of the link its face is.
    if (event.target instanceof Element && event.target.closest(FACE_LINK)) event.preventDefault();
    if (turn === "open") {
      onOpen?.(id);
      return;
    }
    const mark = event.target instanceof Element && event.target.closest(MARK) !== null;
    press(id, { range: event.shiftKey, toggle: event.metaKey || event.ctrlKey || mark });
  };

  const itemProps = (id: string): SelectionItemProps => ({
    ref: (element) => {
      if (!element) return;
      elements.current.set(id, element);
      return () => {
        if (elements.current.get(id) === element) elements.current.delete(id);
      };
    },
    tabIndex: id === active ? 0 : -1,
    "aria-selected": selected.has(id),
    "data-selection-item": id,
    onClick: onClick(id),
    onDoubleClick: (event) => {
      if (whoseClick(event, false) === "leave") return;
      // Where one click opens (`browse`, `openOnClick`), two are two presses.
      if (browse || opensOnClick(id)) return;
      onOpen?.(id);
    },
    // Shift and a click would also mark the text between the two; the focus is set by the click.
    // In a field inside the item (a name being changed) that is how its text is marked.
    onMouseDown: (event) => {
      if (!event.shiftKey || whoseClick(event, false) === "leave") return;
      event.preventDefault();
    },
    onKeyDown: onKeyDown(id),
    onFocus: (event) => {
      focusItem.current = id;
      if (event.target === event.currentTarget) setFocused(id);
    },
    onBlur: () => {
      focusItem.current = null;
    },
  });

  return {
    selected,
    active,
    isSelected: (id) => selected.has(id),
    select,
    toggle,
    selectAll: () => change(ids),
    clear: () => change([]),
    press,
    menuProps: (id, { whileChoosing = false } = {}) => ({
      onOpenChange: (open) => {
        if (!open) return;
        menuOn.current = id;
        const touch = window.matchMedia("(pointer: coarse)").matches;
        const chosen = selected.has(id);
        if (choosesOnOpen({ chosen, anyChosen: selected.size > 0, whileChoosing, touch })) {
          select([id]);
        }
      },
      onOpenChangeComplete: (open) => {
        if (open) return;
        if (menuOn.current === id) menuOn.current = null;
        // Where an entry of this menu took its item away, the focus went to the neighbour; the
        // menu, closing, gives it back to its trigger, which is gone or inert by now.
        const handed = handedOff.current;
        if (handed?.from !== id) return;
        handedOff.current = null;
        const neighbour = elements.current.get(handed.to);
        if (neighbour?.isConnected && focusLost(document.activeElement)) neighbour.focus();
      },
    }),
    containerProps: {
      role: "grid",
      "aria-multiselectable": true,
      onFocus: () => {
        focusInBox.current = true;
      },
      onBlur: () => {
        focusInBox.current = false;
      },
    },
    itemProps,
  };
}
