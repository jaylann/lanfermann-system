"use client";

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useEffectEvent,
  useSyncExternalStore,
} from "react";

import { Kbd } from "@/components/kbd/kbd";
import { cn } from "@/lib/cn";
import {
  dependsOnPlatform,
  detectPlatform,
  matchesShortcut,
  type OverlayRole,
  type Platform,
  pressedEntry,
  shortcutKeys,
  shortcutRests,
} from "@/lib/shortcut";
import { useLocale } from "@/locale/locale";
import type { Locale } from "@/locale/messages";

const PlatformContext = createContext<Platform | undefined>(undefined);

export type ShortcutProviderProps = {
  /** The kind of keyboard the reader has, as the server knows it. */
  platform: Platform;
  children: ReactNode;
};

/**
 * Tells every `Shortcut` below which keyboard to draw, for an app whose server knows it (from
 * the `Sec-CH-UA-Platform` header, or a cookie set on the first visit). The page then arrives
 * with the right keys. Without it a shortcut finds out in the browser.
 */
export function ShortcutProvider({ platform, children }: ShortcutProviderProps) {
  return <PlatformContext value={platform}>{children}</PlatformContext>;
}

// The keyboard does not change while the page is open: nothing to listen to.
const never = () => () => {};
const unknown = () => undefined;

/** The reader's keyboard, or `undefined` for as long as only the browser could say. */
function useKnownPlatform(): Platform | undefined {
  const given = useContext(PlatformContext);
  const detected = useSyncExternalStore<Platform | undefined>(never, detectPlatform, unknown);
  return given ?? detected;
}

/** The kind of keyboard the reader has: `apple` or `other`. On the server it is `other`. */
export function usePlatform(): Platform {
  return useKnownPlatform() ?? "other";
}

export type ShortcutProps = Omit<ComponentProps<"kbd">, "children"> & {
  /**
   * The shortcut, as its keys joined by a plus: `mod+k`, `mod+shift+p`, `esc`, `/`. `mod` is
   * ⌘ on an Apple device and Strg elsewhere (Ctrl on an English page).
   */
  keys: string;
  /** Draw it for this keyboard, whatever the reader has: for a page that documents both. */
  platform?: Platform;
  /**
   * The language of the keys' words off an Apple keyboard (Strg and Entf, or Ctrl and Del) and
   * of their names for assistive tech. Left out, the one of the nearest `LocaleProvider`
   * (German without one).
   */
  locale?: Locale;
};

/**
 * A keyboard shortcut in the keys of the reader's own keyboard: ⌘ K on a Mac, Strg K on
 * Windows, Ctrl K on an English page. Put it at the end of the menu entry, the button or the
 * tooltip that the shortcut stands for. It only shows the keys; `useShortcut` listens for them.
 *
 * A page that comes from a server cannot know the keyboard. A shortcut that differs between
 * keyboards therefore keeps its place but stays unseen until the browser has looked, rather
 * than showing the wrong key first. A `ShortcutProvider` spares it the wait.
 */
export function Shortcut({
  keys,
  platform: fixed,
  locale: localeProp,
  className,
  ...props
}: ShortcutProps) {
  const known = useKnownPlatform();
  const provided = useLocale().locale;
  const locale = localeProp ?? provided;
  const platform = fixed ?? known ?? "other";
  const waits = fixed === undefined && known === undefined && dependsOnPlatform(keys);
  const caps = shortcutKeys(keys, platform, locale);
  return (
    <kbd
      data-slot="shortcut"
      data-platform={waits ? undefined : platform}
      className={cn("inline-flex shrink-0 items-center gap-1", waits && "invisible", className)}
      {...props}
    >
      {/* A symbol is read out differently by every screen reader, or not at all. */}
      <span className="sr-only">{caps.map((cap) => cap.name).join(" ")}</span>
      {caps.map((cap, index) => (
        <Kbd key={index} aria-hidden>
          {cap.label}
        </Kbd>
      ))}
    </kbd>
  );
}

export type UseShortcutOptions = {
  /** Set to `false` while the shortcut should not answer: what it does has nothing to act on. */
  enabled?: boolean;
  /**
   * The overlays it rests in while one of them holds the focus: `dialog` (also a drawer or a
   * popover), `alertdialog`, `menu` and `listbox` (the list of a select), all four unless said
   * otherwise. `[]` for a key that answers over everything, as the palette's ⌘K does.
   */
  restIn?: readonly OverlayRole[];
  /**
   * An element of the part that listens, for a part that stands in an overlay itself (the
   * sidebar in a phone's drawer, a search field in a dialog). The overlay around it is its own:
   * there the shortcut answers, while a menu or a question opened over it still holds it back.
   * Arrow keys, Home and End never get out of a dialog or drawer (Base UI keeps them for the
   * parts inside), so a part in there that answers to them takes them in its own `onKeyDown`.
   */
  owner?: RefObject<Element | null>;
};

/**
 * Calls `onPress` when the shortcut is pressed anywhere in the window, written like the `keys`
 * of a `Shortcut`. The browser's own action for those keys is stopped, also while they are
 * held down; a press that is held down counts once.
 *
 * It keeps out of the way where the focus is somewhere else. A shortcut without ⌘, Strg or Alt
 * (`/`, `shift+n`) does not answer while the reader types into a field. No shortcut answers
 * while a dialog, an alert dialog, a menu or the list of a select holds the focus (`restIn`),
 * commands included: the question comes first, a menu takes letters for its typeahead, and ⌘↑
 * must not leave the folder behind a question that is still open. Give `owner` to a part that
 * stands in such an overlay itself.
 */
export function useShortcut(
  keys: string,
  onPress: (event: KeyboardEvent) => void,
  { enabled = true, restIn, owner }: UseShortcutOptions = {},
): void {
  const platform = usePlatform();
  const pressed = useEffectEvent(onPress);
  // Read at the press: a list written inline is new on every render, and a ref fills later.
  const rests = useEffectEvent((event: KeyboardEvent) =>
    shortcutRests(event.target, keys, { roles: restIn, owner: owner?.current }),
  );

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (!matchesShortcut(event, keys, platform) || rests(event)) return;
      // A held key repeats: the browser's action stays stopped (no scrolling, no find), and the
      // shortcut counts the press once.
      event.preventDefault();
      if (!event.repeat) pressed(event);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keys, platform, enabled]);
}

/** One entry of a keymap for `useShortcuts`. */
export type ShortcutBinding = {
  /**
   * The shortcut, written like the `keys` of a `Shortcut`, or several that do the same
   * (`["backspace", "delete"]`).
   */
  keys: string | readonly string[];
  onPress: (event: KeyboardEvent) => void;
  /** Set to `false` while this entry should not answer; the others still do. */
  enabled?: boolean;
};

/**
 * Binds a whole keymap at once: `useShortcut` for a page with many keys, written as one table
 * that a `ShortcutList` can show as well. A press is taken by the first entry that answers to
 * it. The options are `useShortcut`'s and hold for every entry: it rests in a field and in an
 * overlay the same way.
 */
export function useShortcuts(
  bindings: readonly ShortcutBinding[],
  { enabled = true, restIn, owner }: UseShortcutOptions = {},
): void {
  const platform = usePlatform();
  // The keymap of the last render, read at the press: one written inline is new on every
  // render, and the listener stays.
  const press = useEffectEvent((event: KeyboardEvent) => {
    const pressed = pressedEntry(event, bindings, platform);
    if (pressed === undefined) return;
    if (shortcutRests(event.target, pressed.keys, { roles: restIn, owner: owner?.current })) {
      return;
    }
    // As in `useShortcut`: a held key keeps the browser's action stopped and counts once.
    event.preventDefault();
    if (!event.repeat) pressed.entry.onPress(event);
  });

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.defaultPrevented) press(event);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}
