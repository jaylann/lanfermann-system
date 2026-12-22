import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  alternatives,
  dependsOnPlatform,
  hasCommandKey,
  isOverlayTarget,
  isTypingTarget,
  type KeyPress,
  matchesShortcut,
  pressedEntry,
  shortcutKeys,
  shortcutRests,
} from "./shortcut";

function press(key: string, held: Partial<KeyPress> = {}): KeyPress {
  return {
    key,
    code: "",
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    ...held,
  };
}

describe("shortcutKeys", () => {
  it("writes the words of an English keyboard when asked to", () => {
    const labels = (keys: string) => shortcutKeys(keys, "other", "en").map((key) => key.label);
    expect(labels("mod+delete")).toEqual(["Ctrl", "Del"]);
    expect(labels("space")).toEqual(["Space"]);
    expect(shortcutKeys("mod+shift+up", "apple", "en").map((key) => key.name)).toEqual([
      "Command",
      "Shift",
      "Up arrow",
    ]);
    // German stays the default.
    expect(shortcutKeys("mod+delete", "other").map((key) => key.label)).toEqual(["Strg", "Entf"]);
  });

  it("draws the command key of each kind of keyboard", () => {
    expect(shortcutKeys("mod+k", "apple").map((key) => key.label)).toEqual(["⌘", "K"]);
    expect(shortcutKeys("mod+k", "other").map((key) => key.label)).toEqual(["Strg", "K"]);
  });

  it("keeps the order the shortcut is written in", () => {
    expect(shortcutKeys("mod+shift+p", "apple").map((key) => key.label)).toEqual(["⌘", "⇧", "P"]);
  });

  it("names every key for assistive tech", () => {
    expect(shortcutKeys("mod+enter", "apple").map((key) => key.name)).toEqual([
      "Befehlstaste",
      "Eingabetaste",
    ]);
    expect(shortcutKeys("alt+up", "other").map((key) => key.name)).toEqual([
      "Alt",
      "Pfeil nach oben",
    ]);
  });

  // Every named key on both keyboards in both languages. The German words stand as they did
  // before they moved into the locale table.
  const named = "mod+ctrl+alt+shift+enter+esc+tab+space+backspace+delete+up+down+left+right+plus";
  const capsOf = (platform: "apple" | "other", locale: "de" | "en") =>
    shortcutKeys(named, platform, locale)
      .map((key) => key.label)
      .join(" ");
  const namesOf = (platform: "apple" | "other", locale: "de" | "en") =>
    shortcutKeys(named, platform, locale)
      .map((key) => key.name)
      .join(", ");

  it("draws every named key in the language of the page", () => {
    expect(capsOf("other", "de")).toBe("Strg Strg Alt ⇧ ↵ Esc ⇥ Leertaste ⌫ Entf ↑ ↓ ← → +");
    expect(capsOf("other", "en")).toBe("Ctrl Ctrl Alt ⇧ ↵ Esc ⇥ Space ⌫ Del ↑ ↓ ← → +");
    // An Apple keyboard prints symbols, the same in every language; the space bar is a word.
    expect(capsOf("apple", "de")).toBe("⌘ ⌃ ⌥ ⇧ ↵ Esc ⇥ Leertaste ⌫ ⌦ ↑ ↓ ← → +");
    expect(capsOf("apple", "en")).toBe("⌘ ⌃ ⌥ ⇧ ↵ Esc ⇥ Space ⌫ ⌦ ↑ ↓ ← → +");
  });

  it("names every named key in the language of the page", () => {
    const germanRest =
      "Umschalttaste, Eingabetaste, Escape, Tabulatortaste, Leertaste, Rücktaste, Entfernen, " +
      "Pfeil nach oben, Pfeil nach unten, Pfeil nach links, Pfeil nach rechts, Plus";
    const englishRest =
      "Shift, Enter, Escape, Tab, Space, Backspace, Delete, " +
      "Up arrow, Down arrow, Left arrow, Right arrow, Plus";
    expect(namesOf("apple", "de")).toBe(`Befehlstaste, Control, Wahltaste, ${germanRest}`);
    expect(namesOf("other", "de")).toBe(`Steuerung, Steuerung, Alt, ${germanRest}`);
    expect(namesOf("apple", "en")).toBe(`Command, Control, Option, ${englishRest}`);
    expect(namesOf("other", "en")).toBe(`Control, Control, Alt, ${englishRest}`);
  });

  it("takes a sign as it is, and the plus by its name", () => {
    expect(shortcutKeys("/", "other")).toEqual([{ label: "/", name: "/" }]);
    expect(shortcutKeys("mod+plus", "other").map((key) => key.label)).toEqual(["Strg", "+"]);
  });
});

describe("matchesShortcut", () => {
  it("takes ⌘ on an Apple keyboard and Strg on the others", () => {
    expect(matchesShortcut(press("k", { metaKey: true }), "mod+k", "apple")).toBe(true);
    expect(matchesShortcut(press("k", { ctrlKey: true }), "mod+k", "apple")).toBe(false);
    expect(matchesShortcut(press("k", { ctrlKey: true }), "mod+k", "other")).toBe(true);
    expect(matchesShortcut(press("k", { metaKey: true }), "mod+k", "other")).toBe(false);
  });

  it("does not fire when another modifier is held as well", () => {
    expect(matchesShortcut(press("k", { metaKey: true, shiftKey: true }), "mod+k", "apple")).toBe(
      false,
    );
    expect(matchesShortcut(press("k", { metaKey: true, altKey: true }), "mod+k", "apple")).toBe(
      false,
    );
    expect(matchesShortcut(press("k"), "mod+k", "apple")).toBe(false);
  });

  it("follows the layout: the letter a key types counts, in either case", () => {
    expect(
      matchesShortcut(press("K", { metaKey: true, shiftKey: true }), "mod+shift+k", "apple"),
    ).toBe(true);
    // On a German keyboard the key marked Z sits where a US keyboard has Y.
    expect(matchesShortcut(press("z", { ctrlKey: true, code: "KeyY" }), "mod+z", "other")).toBe(
      true,
    );
  });

  it("goes by the place of the key while Alt is held, because Alt changes what it types", () => {
    expect(matchesShortcut(press("˚", { altKey: true, code: "KeyK" }), "alt+k", "apple")).toBe(
      true,
    );
    expect(matchesShortcut(press("˚", { altKey: true, code: "KeyJ" }), "alt+k", "apple")).toBe(
      false,
    );
  });

  it("knows the named keys", () => {
    expect(matchesShortcut(press("Escape"), "esc", "other")).toBe(true);
    expect(matchesShortcut(press("Enter", { metaKey: true }), "mod+enter", "apple")).toBe(true);
    expect(matchesShortcut(press("ArrowDown"), "down", "apple")).toBe(true);
    expect(matchesShortcut(press(" "), "space", "apple")).toBe(true);
  });

  it("does not compare Shift for a sign, which needs it on some layouts only", () => {
    expect(matchesShortcut(press("?", { shiftKey: true }), "?", "other")).toBe(true);
    expect(matchesShortcut(press("/"), "/", "other")).toBe(true);
    expect(matchesShortcut(press("7", { shiftKey: true }), "7", "other")).toBe(false);
  });

  it("is never a shortcut without a key", () => {
    expect(matchesShortcut(press("Meta", { metaKey: true }), "mod", "apple")).toBe(false);
  });
});

describe("hasCommandKey", () => {
  it("tells a command from a plain key", () => {
    expect(hasCommandKey("mod+k")).toBe(true);
    expect(hasCommandKey("alt+up")).toBe(true);
    expect(hasCommandKey("shift+a")).toBe(false);
    expect(hasCommandKey("/")).toBe(false);
  });
});

describe("dependsOnPlatform", () => {
  it("is true for the keys the two keyboards print differently, and only those", () => {
    expect(dependsOnPlatform("mod+k")).toBe(true);
    expect(dependsOnPlatform("ctrl+tab")).toBe(true);
    expect(dependsOnPlatform("alt+up")).toBe(true);
    expect(dependsOnPlatform("delete")).toBe(true);
    expect(dependsOnPlatform("shift+n")).toBe(false);
    expect(dependsOnPlatform("esc")).toBe(false);
  });
});

type FakeOptions = { role?: string; parent?: FakeElement; editable?: boolean };

/**
 * A stand-in for an element, as far as the focus checks look at one: its tag, its role, its
 * parent, whether its text is editable. The unit tests run without a DOM; the stories check the
 * real one.
 */
class FakeElement extends EventTarget {
  readonly tagName: string;
  readonly parentElement: FakeElement | null;
  readonly isContentEditable: boolean;
  /** Closed, and still there while it fades out. */
  closed = false;
  readonly #role: string | null;

  constructor(tagName: string, { role, parent, editable = false }: FakeOptions = {}) {
    super();
    this.tagName = tagName.toUpperCase();
    this.#role = role ?? null;
    this.parentElement = parent ?? null;
    this.isContentEditable = editable;
  }

  getAttribute(name: string): string | null {
    if (name === "data-closed") return this.closed ? "" : null;
    return name === "role" ? this.#role : null;
  }

  /** Whether `other` is this element or stands inside it. */
  contains(other: unknown): boolean {
    for (let node = other instanceof FakeElement ? other : null; node; node = node.parentElement) {
      if (node === this) return true;
    }
    return false;
  }
}

/** A fake as the element it stands for: `Element` is the fake's class while the tests run. */
function asElement(fake: FakeElement): Element {
  if (fake instanceof Element) return fake;
  throw new Error("Element is not stubbed with FakeElement.");
}

/**
 * A viewer in a drawer over the page: its stage is the owner of its keys. A menu opened inside
 * the drawer's element, and a question in a dialog of its own, stand over it.
 */
function viewerPage() {
  const body = new FakeElement("body");
  const drawer = new FakeElement("div", { role: "dialog", parent: body });
  const stage = new FakeElement("div", { parent: drawer });
  const drawerMenu = new FakeElement("div", { role: "menu", parent: drawer });
  const question = new FakeElement("div", { role: "alertdialog", parent: body });
  const other = new FakeElement("div", { role: "dialog", parent: body });
  return {
    stage,
    onStage: new FakeElement("img", { parent: stage }),
    drawerKey: new FakeElement("button", { parent: drawer }),
    drawerField: new FakeElement("input", { parent: drawer }),
    menuRow: new FakeElement("div", { role: "menuitem", parent: drawerMenu }),
    questionKey: new FakeElement("button", { parent: question }),
    otherKey: new FakeElement("button", { parent: other }),
  };
}

/** A small page: a list with a field, and over it a dialog, an alert, a menu and a select. */
function page() {
  const body = new FakeElement("body");
  const list = new FakeElement("div", { parent: body });
  const dialog = new FakeElement("div", { role: "dialog", parent: body });
  const alert = new FakeElement("div", { role: "alertdialog", parent: body });
  const menu = new FakeElement("div", { role: "menu", parent: body });
  const select = new FakeElement("div", { role: "listbox", parent: body });
  return {
    body,
    row: new FakeElement("button", { parent: list }),
    field: new FakeElement("input", { parent: list }),
    note: new FakeElement("div", { parent: list, editable: true }),
    dialogKey: new FakeElement("button", { parent: dialog }),
    dialogField: new FakeElement("textarea", { parent: dialog }),
    alertKey: new FakeElement("button", { parent: alert }),
    menuRow: new FakeElement("div", { role: "menuitem", parent: menu }),
    option: new FakeElement("div", { role: "option", parent: select }),
  };
}

describe("the focus checks", () => {
  beforeEach(() => {
    vi.stubGlobal("Element", FakeElement);
    vi.stubGlobal("HTMLElement", FakeElement);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("tell a field and editable text from the rest", () => {
    const { row, field, note, dialogField } = page();
    expect(isTypingTarget(field)).toBe(true);
    expect(isTypingTarget(dialogField)).toBe(true);
    expect(isTypingTarget(note)).toBe(true);
    expect(isTypingTarget(row)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });

  it("find a press in a dialog, an alert dialog, a menu or a select's list", () => {
    const { body, row, field, dialogKey, dialogField, alertKey, menuRow, option } = page();
    for (const inside of [dialogKey, dialogField, alertKey, menuRow, option]) {
      expect(isOverlayTarget(inside)).toBe(true);
    }
    for (const outside of [body, row, field, null]) {
      expect(isOverlayTarget(outside)).toBe(false);
    }
  });

  it("do not count an overlay that has been closed and still fades out", () => {
    const dialog = new FakeElement("div", { role: "dialog" });
    const menu = new FakeElement("div", { role: "menu", parent: dialog });
    const row = new FakeElement("div", { role: "menuitem", parent: menu });
    menu.closed = true;
    // What it was opened over still stands.
    expect(isOverlayTarget(row)).toBe(true);
    dialog.closed = true;
    expect(isOverlayTarget(row)).toBe(false);
  });

  it("count only the overlays asked for, and none for an empty list", () => {
    const { dialogKey, alertKey, menuRow, option } = page();
    const roles = ["alertdialog", "menu"] as const;
    expect(isOverlayTarget(dialogKey, { roles })).toBe(false);
    expect(isOverlayTarget(option, { roles })).toBe(false);
    expect(isOverlayTarget(alertKey, { roles })).toBe(true);
    expect(isOverlayTarget(menuRow, { roles })).toBe(true);
    expect(isOverlayTarget(menuRow, { roles: [] })).toBe(false);
  });

  it("let a plain key rest in a field, and every key in an overlay", () => {
    const { row, field, dialogKey, menuRow } = page();
    // On the page: nothing rests.
    expect(shortcutRests(row, "shift+n")).toBe(false);
    expect(shortcutRests(row, "mod+up")).toBe(false);
    // In a field a plain key would be typed; a command is not.
    expect(shortcutRests(field, "shift+n")).toBe(true);
    expect(shortcutRests(field, "mod+up")).toBe(false);
    // Behind a question, or in a menu's typeahead, commands rest too.
    expect(shortcutRests(dialogKey, "shift+n")).toBe(true);
    expect(shortcutRests(dialogKey, "mod+up")).toBe(true);
    expect(shortcutRests(menuRow, "n")).toBe(true);
    // Unless the overlay is not counted.
    expect(shortcutRests(dialogKey, "mod+up", { roles: [] })).toBe(false);
  });

  it("leave the owner's own overlay out: a press inside it answers", () => {
    const { stage, onStage, drawerKey } = viewerPage();
    const owner = asElement(stage);
    expect(isOverlayTarget(onStage, { owner })).toBe(false);
    expect(isOverlayTarget(drawerKey, { owner })).toBe(false);
    expect(shortcutRests(onStage, "right", { owner })).toBe(false);
    expect(shortcutRests(drawerKey, "mod+b", { owner })).toBe(false);
    // Without an owner the drawer is an overlay like any other.
    expect(isOverlayTarget(drawerKey)).toBe(true);
    expect(isOverlayTarget(drawerKey, { owner: null })).toBe(true);
  });

  it("still count every other overlay, also one inside the owner's", () => {
    const { stage, menuRow, questionKey, otherKey } = viewerPage();
    const owner = asElement(stage);
    expect(isOverlayTarget(otherKey, { owner })).toBe(true);
    expect(isOverlayTarget(questionKey, { owner })).toBe(true);
    // The innermost overlay decides: a menu inside the drawer takes its keys.
    expect(isOverlayTarget(menuRow, { owner })).toBe(true);
    expect(shortcutRests(otherKey, "mod+b", { owner })).toBe(true);
  });

  it("keep the field rule inside the owner's overlay", () => {
    const { stage, drawerField } = viewerPage();
    const owner = asElement(stage);
    expect(shortcutRests(drawerField, "right", { owner })).toBe(true);
    expect(shortcutRests(drawerField, "mod+b", { owner })).toBe(false);
  });
});

describe("pressedEntry", () => {
  const keymap = [
    { keys: "shift+n", action: "folder" },
    { keys: ["backspace", "delete"], action: "trash" },
    { keys: "esc", action: "close", enabled: false },
    { keys: "esc", action: "clear" },
    { keys: "mod+up", action: "up" },
  ];
  const found = (key: string, held: Partial<KeyPress> = {}) =>
    pressedEntry(press(key, held), keymap, "apple");

  it("finds the entry a press is, with the shortcut of it that matched", () => {
    expect(found("N", { shiftKey: true })).toEqual({ entry: keymap[0], keys: "shift+n" });
    expect(found("ArrowUp", { metaKey: true })?.entry.action).toBe("up");
  });

  it("matches any of an entry's shortcuts", () => {
    expect(found("Backspace")).toEqual({ entry: keymap[1], keys: "backspace" });
    expect(found("Delete")).toEqual({ entry: keymap[1], keys: "delete" });
  });

  it("passes over an entry that is switched off, to the next with the same keys", () => {
    expect(found("Escape")?.entry.action).toBe("clear");
  });

  it("finds nothing for a press that is in no entry, or in no entry on this keyboard", () => {
    expect(found("n")).toBeUndefined();
    expect(found("ArrowUp", { ctrlKey: true })).toBeUndefined();
    expect(pressedEntry(press("Escape"), [], "other")).toBeUndefined();
  });

  it("takes one shortcut as a list of one", () => {
    expect(alternatives("mod+k")).toEqual(["mod+k"]);
    expect(alternatives(["j", "down"])).toEqual(["j", "down"]);
  });
});
