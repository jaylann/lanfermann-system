import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  choosesOnOpen,
  itemAcross,
  itemBeside,
  type ItemBox,
  type ItemClick,
  neighbourOf,
  rangeOf,
  whoseClick,
  withRun,
} from "./use-selection";

/** A tile 160 wide and 200 high at a column and a row of a grid with 12px gaps. */
const tile = (id: string, column: number, top: number, height = 200): ItemBox => ({
  id,
  top,
  bottom: top + height,
  left: column * 172,
  right: column * 172 + 160,
});

// Folders: a row of three short tiles. Files: four columns, two rows, under a label.
const BOXES: ItemBox[] = [
  tile("badges", 0, 0, 44),
  tile("entwuerfe", 1, 0, 44),
  tile("archiv", 2, 0, 44),
  tile("hero", 0, 90),
  tile("thumbnail", 1, 90),
  tile("badge", 2, 90),
  tile("logo", 3, 90),
  tile("angebot", 0, 302),
  tile("preise", 1, 302),
];

/** A card of a board: columns 272 apart, cards stacked with 8px between them. */
const card = (id: string, column: number, top: number, height = 72): ItemBox => ({
  id,
  top,
  bottom: top + height,
  left: column * 272,
  right: column * 272 + 260,
});

// Three columns of cards of different heights; the middle one is empty below its first card.
const BOARD: ItemBox[] = [
  card("a", 0, 0),
  card("b", 0, 80, 120),
  card("c", 0, 208),
  card("d", 1, 0, 40),
  card("e", 2, 0),
  card("f", 2, 80),
  card("g", 2, 160),
];

describe("itemBeside", () => {
  it("goes to the card in the next column nearest in height", () => {
    expect(itemBeside(BOARD, "b", "right")).toBe("d");
    expect(itemBeside(BOARD, "d", "right")).toBe("e");
    expect(itemBeside(BOARD, "g", "left")).toBe("d");
    expect(itemBeside(BOARD, "d", "left")).toBe("a");
    expect(itemBeside(BOARD, "c", "right")).toBe("d");
  });

  it("stops at the first and the last column", () => {
    expect(itemBeside(BOARD, "a", "left")).toBeNull();
    expect(itemBeside(BOARD, "f", "right")).toBeNull();
    expect(itemBeside(BOARD, "missing", "right")).toBeNull();
  });
});

describe("itemAcross", () => {
  it("goes down to the item in the same column of the next row", () => {
    expect(itemAcross(BOXES, "thumbnail", "down")).toBe("preise");
  });

  it("goes up to the item in the same column of the row above", () => {
    expect(itemAcross(BOXES, "preise", "up")).toBe("thumbnail");
  });

  it("crosses from the short folder row into the files", () => {
    expect(itemAcross(BOXES, "archiv", "down")).toBe("badge");
    expect(itemAcross(BOXES, "logo", "up")).toBe("archiv");
  });

  it("takes the closest item where the next row is shorter", () => {
    expect(itemAcross(BOXES, "logo", "down")).toBe("preise");
  });

  it("has nowhere to go past the first and the last row", () => {
    expect(itemAcross(BOXES, "entwuerfe", "up")).toBeNull();
    expect(itemAcross(BOXES, "angebot", "down")).toBeNull();
  });

  it("knows nothing of an item it was not given", () => {
    expect(itemAcross(BOXES, "gone", "down")).toBeNull();
  });
});

describe("rangeOf", () => {
  const ids = ["a", "b", "c", "d", "e"];

  it("takes the ids between two, both included, in the order shown", () => {
    expect(rangeOf(ids, "b", "d")).toEqual(["b", "c", "d"]);
    expect(rangeOf(ids, "d", "b")).toEqual(["b", "c", "d"]);
  });

  it("is the one id where both ends are the same", () => {
    expect(rangeOf(ids, "c", "c")).toEqual(["c"]);
  });

  it("is only the end where the start is gone", () => {
    expect(rangeOf(ids, "gone", "c")).toEqual(["c"]);
    expect(rangeOf(ids, "c", "gone")).toEqual([]);
  });
});

describe("withRun", () => {
  const ids = ["a", "b", "c", "d", "e"];

  it("adds the run to what is chosen, in the order shown", () => {
    expect(withRun(ids, ["e"], "b", "c")).toEqual(["b", "c", "e"]);
    expect(withRun(ids, ["a", "d"], "d", "b")).toEqual(["a", "b", "c", "d"]);
  });

  it("never takes anything away", () => {
    expect(withRun(ids, ["a", "b", "c"], "b", "b")).toEqual(["a", "b", "c"]);
  });

  it("adds only the end where the start is gone", () => {
    expect(withRun(ids, ["a"], "gone", "c")).toEqual(["a", "c"]);
  });

  it("drops what is no longer shown", () => {
    expect(withRun(ids, ["gone", "a"], "d", "e")).toEqual(["a", "d", "e"]);
  });
});

describe("neighbourOf", () => {
  const before = ["a", "b", "c", "d", "e"];

  it("is the item that now stands in the place of the one that left", () => {
    expect(neighbourOf(before, new Set(["a", "b", "d", "e"]), "c")).toBe("d");
  });

  it("skips the others that left with it", () => {
    expect(neighbourOf(before, new Set(["a", "e"]), "b")).toBe("e");
  });

  it("is the one before where nothing after it is left", () => {
    expect(neighbourOf(before, new Set(["a", "b", "c"]), "e")).toBe("c");
    expect(neighbourOf(before, new Set(["a"]), "d")).toBe("a");
  });

  it("is nothing where nothing is left, or the item was not there", () => {
    expect(neighbourOf(before, new Set(), "c")).toBeNull();
    expect(neighbourOf(before, new Set(["a"]), "gone")).toBeNull();
  });
});

/**
 * An element of a made-up page: the selectors it matches (`button`, `[data-selection-toggle]`)
 * and where it stands. Enough of the DOM for `closest` and `contains`, which is all the rule reads.
 */
class FakeElement {
  constructor(
    readonly is: readonly string[],
    readonly parent: FakeElement | null = null,
  ) {}
  closest(selectors: string): FakeElement | null {
    const wanted = selectors.split(",").map((selector) => selector.trim());
    if (this.is.some((is) => wanted.includes(is))) return this;
    return this.parent ? this.parent.closest(selectors) : null;
  }
  contains(other: unknown): boolean {
    for (let node = other instanceof FakeElement ? other : null; node; node = node.parent) {
      if (node === this) return true;
    }
    return false;
  }
}

describe("whoseClick", () => {
  // The rule asks `instanceof Element`; the unit tests run without a DOM.
  beforeAll(() => vi.stubGlobal("Element", FakeElement));
  afterAll(() => vi.unstubAllGlobals());

  const row = new FakeElement(["tr"]);
  const cell = new FakeElement(["td"], row);
  const mark = new FakeElement(["[data-selection-toggle]"], cell);
  const menuKey = new FakeElement(["button"], cell);
  const keyIcon = new FakeElement(["svg"], menuKey);
  const field = new FakeElement(["input"], cell);
  const link = new FakeElement(["a[href]"], cell);
  const faceLink = new FakeElement(["a[href]", "[data-selection-link]"], cell);
  const inFace = new FakeElement(["span"], faceLink);
  // A menu's row and its padding in a portal: React bubbles their clicks up through the row,
  // which does not hold them.
  const portal = new FakeElement(["div"]);
  const portalRow = new FakeElement(["[role='menuitem']"], portal);

  /** A click on `target` heard by `row`, with these keys held. */
  const click = (target: FakeElement, keys: Partial<ItemClick> = {}): ItemClick => ({
    target,
    currentTarget: row,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    button: 0,
    ...keys,
  });

  it("opens an item that opens on a plain click", () => {
    expect(whoseClick(click(cell), true)).toBe("open");
    expect(whoseClick(click(row), true)).toBe("open");
  });

  it("leaves a click in the item's controls, or out of a portal, to them", () => {
    for (const target of [menuKey, keyIcon, field, link, portalRow, portal]) {
      expect(whoseClick(click(target), true)).toBe("leave");
      expect(whoseClick(click(target), false)).toBe("leave");
    }
  });

  it("takes a plain click on the link its face is, and leaves one with a key to the link", () => {
    expect(whoseClick(click(inFace), true)).toBe("open");
    expect(whoseClick(click(inFace), false)).toBe("choose");
    for (const keys of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) {
      expect(whoseClick(click(inFace, keys), true)).toBe("leave");
    }
  });

  it("chooses on the mark, with a key held or another button", () => {
    expect(whoseClick(click(mark), true)).toBe("choose");
    for (const keys of [
      { metaKey: true },
      { ctrlKey: true },
      { shiftKey: true },
      { altKey: true },
      { button: 1 },
    ]) {
      expect(whoseClick(click(cell, keys), true)).toBe("choose");
    }
  });

  it("chooses on a plain click where the item does not open", () => {
    expect(whoseClick(click(cell), false)).toBe("choose");
  });

  it("takes the item itself as the item's, also where it matches a control", () => {
    const button = new FakeElement(["button"]);
    expect(whoseClick({ ...click(button), currentTarget: button }, false)).toBe("choose");
  });
});

describe("choosesOnOpen", () => {
  const menu = {
    chosen: false,
    anyChosen: false,
    whileChoosing: false,
    touch: false,
  };

  it("chooses an item that is not chosen", () => {
    expect(choosesOnOpen(menu)).toBe(true);
    expect(choosesOnOpen({ ...menu, anyChosen: true })).toBe(true);
  });

  it("leaves the choice of an item that is chosen as it is", () => {
    expect(choosesOnOpen({ ...menu, chosen: true, anyChosen: true })).toBe(false);
  });

  it("with `whileChoosing` begins no choice, only joins one already begun", () => {
    expect(choosesOnOpen({ ...menu, whileChoosing: true })).toBe(false);
    expect(choosesOnOpen({ ...menu, whileChoosing: true, anyChosen: true })).toBe(true);
  });

  it("never chooses on a touch screen", () => {
    expect(choosesOnOpen({ ...menu, touch: true })).toBe(false);
    expect(choosesOnOpen({ ...menu, touch: true, anyChosen: true })).toBe(false);
  });
});
