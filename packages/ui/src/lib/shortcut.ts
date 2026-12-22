/**
 * Keyboard shortcuts as data: how one is written, how it is drawn on a keyboard, and whether a
 * key press is it. Plain functions without a hook, so the server can draw a shortcut too.
 *
 * A shortcut is written as its keys joined by a plus: `mod+k`, `mod+shift+p`, `esc`, `/`. `mod`
 * is the key an operating system uses for its commands: ⌘ on Apple devices, Strg elsewhere.
 * The other names are `ctrl`, `alt`, `shift`, `enter`, `esc`, `tab`, `space`, `backspace`,
 * `delete`, `up`, `down`, `left`, `right` and `plus`; anything else is the character itself.
 */

import { getMessages, type Locale, type Messages } from "@/locale/messages";

/** The two kinds of keyboard a shortcut is drawn for. */
export type Platform = "apple" | "other";

/** One key of a shortcut: what stands on its cap, and what it is called when read out. */
export type ShortcutKey = { label: string; name: string };

type Modifier = "mod" | "ctrl" | "alt" | "shift";

const modifiers: ReadonlySet<string> = new Set<Modifier>(["mod", "ctrl", "alt", "shift"]);

/** The keys the two kinds of keyboard print differently: a symbol on Apple's, a word elsewhere. */
const platformKeys: ReadonlySet<string> = new Set(["mod", "ctrl", "alt", "delete"]);

/**
 * A named key as it stands on that keyboard, or `undefined` for a token that is the character
 * itself. The words come from the locale table (`shortcut`); the symbols are no words and are
 * the same in every language.
 */
function namedKey(
  token: string,
  platform: Platform,
  { caps, names }: Messages["shortcut"],
): ShortcutKey | undefined {
  const apple = platform === "apple";
  switch (token) {
    case "mod":
      return apple ? { label: "⌘", name: names.command } : { label: caps.ctrl, name: names.ctrl };
    case "ctrl":
      return apple ? { label: "⌃", name: names.control } : { label: caps.ctrl, name: names.ctrl };
    case "alt":
      return apple ? { label: "⌥", name: names.option } : { label: caps.alt, name: names.alt };
    case "delete":
      return { label: apple ? "⌦" : caps.delete, name: names.delete };
    case "shift":
      return { label: "⇧", name: names.shift };
    case "enter":
      return { label: "↵", name: names.enter };
    case "esc":
      return { label: caps.esc, name: names.esc };
    case "tab":
      return { label: "⇥", name: names.tab };
    case "space":
      return { label: caps.space, name: names.space };
    case "backspace":
      return { label: "⌫", name: names.backspace };
    case "up":
      return { label: "↑", name: names.up };
    case "down":
      return { label: "↓", name: names.down };
    case "left":
      return { label: "←", name: names.left };
    case "right":
      return { label: "→", name: names.right };
    case "plus":
      return { label: "+", name: names.plus };
    default:
      return undefined;
  }
}

/** The value of `KeyboardEvent.key` for each named key. */
const eventKeys: Record<string, string> = {
  enter: "Enter",
  esc: "Escape",
  tab: "Tab",
  space: " ",
  backspace: "Backspace",
  delete: "Delete",
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  plus: "+",
};

function tokens(keys: string): string[] {
  return keys
    .split("+")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * The keys of a shortcut in the order they are written, as they stand on that keyboard. The
 * words on a keyboard that is not Apple's, and every spoken name, are in `locale`: German unless
 * said otherwise.
 */
export function shortcutKeys(
  keys: string,
  platform: Platform,
  locale: Locale = "de",
): ShortcutKey[] {
  const words = getMessages(locale).shortcut;
  return tokens(keys).map((token) => {
    const named = namedKey(token, platform, words);
    if (named) return named;
    const label = token.length === 1 ? token.toUpperCase() : token;
    return { label, name: label };
  });
}

/** Whether a shortcut holds a key that turns a letter into a command: `mod`, `ctrl` or `alt`. */
export function hasCommandKey(keys: string): boolean {
  return tokens(keys).some((token) => token === "mod" || token === "ctrl" || token === "alt");
}

/** Whether a shortcut is drawn differently on the two kinds of keyboard. */
export function dependsOnPlatform(keys: string): boolean {
  return tokens(keys).some((token) => platformKeys.has(token));
}

/** The parts of a key press a shortcut is compared with. A `KeyboardEvent` is one. */
export type KeyPress = Pick<
  KeyboardEvent,
  "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey"
>;

/**
 * Whether a key press is the shortcut, on that kind of keyboard.
 *
 * A letter is compared by what the key types, not by where it sits, so the shortcut follows the
 * layout: `mod+z` is the key marked Z on a German keyboard too. Two exceptions. With `alt` held
 * a key types another character (⌥K gives ˚), so there the place of the key decides. And a sign
 * such as `?` needs Shift on some layouts and not on others, so for a sign Shift is not compared.
 */
export function matchesShortcut(press: KeyPress, keys: string, platform: Platform): boolean {
  const parts = tokens(keys);
  const key = parts.find((part) => !modifiers.has(part));
  if (!key) return false;

  const wants = (modifier: Modifier) => parts.includes(modifier);
  const meta = platform === "apple" && wants("mod");
  const ctrl = wants("ctrl") || (platform === "other" && wants("mod"));
  if (press.metaKey !== meta || press.ctrlKey !== ctrl || press.altKey !== wants("alt")) {
    return false;
  }

  const named = eventKeys[key];
  const letter = /^[a-z0-9]$/.test(key);
  if ((named !== undefined || letter) && press.shiftKey !== wants("shift")) return false;

  if (named !== undefined) return press.key === named;
  if (letter && wants("alt")) {
    return press.code === (/[0-9]/.test(key) ? `Digit${key}` : `Key${key.toUpperCase()}`);
  }
  return press.key.toLowerCase() === key;
}

/** Whether the keyboard in front of the reader is an Apple one. Only the browser can say. */
export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const hinted = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
    ?.platform;
  return /mac|iphone|ipad|ipod/i.test(hinted || navigator.platform || navigator.userAgent)
    ? "apple"
    : "other";
}

/** Whether a key press lands in something that is typed into: a field, or editable text. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName);
}

/**
 * The roles of what stands over a page and holds the focus while it is open: a dialog (also a
 * drawer, a sheet, a popover), an alert dialog, a menu, and the list of a select.
 */
export type OverlayRole = "dialog" | "alertdialog" | "menu" | "listbox";

/** Every overlay a page's shortcut rests in unless it says otherwise. */
export const overlayRoles: readonly OverlayRole[] = ["dialog", "alertdialog", "menu", "listbox"];

export type OverlayTargetOptions = {
  /** The overlays that count. All four roles unless said otherwise; `[]` counts none. */
  roles?: readonly OverlayRole[];
  /**
   * An element of the part that asks. The overlay around it is the part's own and does not
   * count: a viewer that stands in a drawer still takes its keys there, while a menu or a
   * question opened over it does count.
   */
  owner?: Element | null;
};

/**
 * Whether a key press lands in an overlay over the page that holds the focus (`roles`). The
 * innermost such overlay around the target decides, so a menu opened inside the owner's own
 * dialog still counts. One that has been closed and is on its way out (`data-closed`) does not
 * count: it may hold the focus until it is gone.
 */
export function isOverlayTarget(
  target: EventTarget | null,
  { roles = overlayRoles, owner }: OverlayTargetOptions = {},
): boolean {
  if (!(target instanceof Element) || roles.length === 0) return false;
  const counted: ReadonlySet<string> = new Set(roles);
  let overlay: Element | null = target;
  while (
    overlay !== null &&
    (!counted.has(overlay.getAttribute("role") ?? "") ||
      overlay.getAttribute("data-closed") !== null)
  ) {
    overlay = overlay.parentElement;
  }
  if (overlay === null) return false;
  return !(owner && overlay.contains(owner));
}

/**
 * Whether a page's shortcut lets a key press go by because the focus is somewhere else. In a
 * field a key without ⌘, Strg or Alt would be typed, so only those rest there. In an overlay
 * (`isOverlayTarget`) every key rests, commands too: what stands open comes first, and a page
 * must not leave its folder (⌘↑) behind a question that is still asked.
 */
export function shortcutRests(
  target: EventTarget | null,
  keys: string,
  options?: OverlayTargetOptions,
): boolean {
  if (!hasCommandKey(keys) && isTypingTarget(target)) return true;
  return isOverlayTarget(target, options);
}

/** The shortcuts of an entry of a keymap: one, or several that do the same. */
export function alternatives(keys: string | readonly string[]): readonly string[] {
  return typeof keys === "string" ? [keys] : keys;
}

/** What a keymap is made of, as far as finding the entry a press is goes. */
export type KeymapEntry = { keys: string | readonly string[]; enabled?: boolean };

/**
 * The entry of a keymap a key press is, on that keyboard, with the shortcut of it that matched:
 * the first entry that is not switched off (`enabled: false`) and has the press among its keys.
 * `undefined` when the press is none of them.
 */
export function pressedEntry<Entry extends KeymapEntry>(
  press: KeyPress,
  entries: readonly Entry[],
  platform: Platform,
): { entry: Entry; keys: string } | undefined {
  for (const entry of entries) {
    if (entry.enabled === false) continue;
    const keys = alternatives(entry.keys).find((each) => matchesShortcut(press, each, platform));
    if (keys !== undefined) return { entry, keys };
  }
  return undefined;
}
