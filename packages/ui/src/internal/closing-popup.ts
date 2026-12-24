import { type Ref, type RefCallback, useCallback, useLayoutEffect, useRef } from "react";

import { mergeRefs } from "@/lib/merge-refs";

/** For each popup on the page, where the focus goes as it closes; `null` where that is not sure. */
const homes = new WeakMap<Element, () => HTMLElement | null>();

const isClosed = (popup: Element) => popup.hasAttribute("data-closed");

/** `element`, or, where it stands in a popup that is closing too (a submenu's row), what that goes to. */
function outOfClosed(element: HTMLElement | null): HTMLElement | null {
  const around = element?.closest("[data-closed]");
  return around ? outOfClosed(homes.get(around)?.() ?? null) : element;
}

/** The trigger that says it controls `popup` or a list in it. It says so only while that is open. */
function triggerOf(popup: Element): HTMLElement | null {
  for (const trigger of document.querySelectorAll<HTMLElement>(
    "[data-popup-open][aria-controls]",
  )) {
    const controlled = document.getElementById(trigger.getAttribute("aria-controls") ?? "");
    if (controlled && popup.contains(controlled) && !popup.contains(trigger)) return trigger;
  }
  return null;
}

/**
 * A key a closing popup must not take. Tab goes on, Escape and a chord are the page's, and so is a
 * letter, unless it would be typed: it presses nothing here, and may be a shortcut of the page.
 */
function wouldAct(event: KeyboardEvent): boolean {
  if (event.key === "Tab" || event.key === "Escape") return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  const typed =
    event.target instanceof HTMLElement &&
    event.target.closest("input, textarea, [contenteditable]");
  return typed !== null || !/^\p{L}$/u.test(event.key);
}

const stop = (event: Event) => {
  event.preventDefault();
  event.stopPropagation();
};

/**
 * Keeps the rest of a key press from what has just got the focus: Enter that closed a popup on its
 * way down would press the trigger as it goes on (`keypress`) and open it again.
 */
function takeRestOf(key: string): void {
  const types = ["keydown", "keypress", "keyup"] as const;
  const take = (event: KeyboardEvent) => {
    // Another key that was held with it is let go as ever. Its next press ends the wait, for a
    // key whose end was never told.
    const pressed = event.type === "keydown" && !event.repeat;
    const own = event.key === key && !pressed;
    if (own) stop(event);
    if (pressed || (own && event.type === "keyup")) {
      for (const type of types) window.removeEventListener(type, take, { capture: true });
    }
  };
  for (const type of types) window.addEventListener(type, take, { capture: true });
}

/**
 * Moves the focus without telling what it leaves. A field that goes with its popup has never heard
 * a blur, and one that saves on blur would now save what Escape has given up.
 */
function focusUnheard(target: HTMLElement, byKey: boolean): void {
  const types = ["focusout", "blur"] as const;
  const hush = (event: Event) => event.stopImmediatePropagation();
  for (const type of types) window.addEventListener(type, hush, { capture: true });
  // `focusVisible` as Base UI passes it: a press may have been the last thing the browser saw.
  const options: FocusOptions & { focusVisible?: boolean } = { preventScroll: true };
  if (byKey) options.focusVisible = true;
  target.focus(options);
  for (const type of types) window.removeEventListener(type, hush, { capture: true });
}

/** Tells `field`, in a popup that has opened again, what was kept from it: the focus has left. */
function tellBlur(field: Element): void {
  if (!field.isConnected || field === document.activeElement) return;
  field.dispatchEvent(new FocusEvent("blur"));
  field.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
}

/** Watches one popup for as long as it is on the page. Returns what ends that. */
function watchClosing(popup: HTMLElement, finalFocus: () => unknown): () => void {
  let trigger: HTMLElement | null = null;
  /** What had the focus before the popup took it: `undefined` until it has. */
  let before: HTMLElement | null | undefined;
  /** The key that is down, and whether the last thing done was a press beside the popup. */
  let down: string | null = null;
  let byKey = false;
  let pressedBeside = false;
  /** What lost the focus unheard as the popup closed. */
  let unheard: Element | null = null;

  const home = (): HTMLElement | null => {
    // The caller's own answer: Base UI asks for it, and moves the focus there, once the popup has gone,
    // wherever the reader is by then. Moved before, it would be moved twice.
    if ((finalFocus() ?? true) !== true) return null;
    const opener = trigger?.isConnected ? trigger : null;
    // Opened by a script with the focus elsewhere: whose it is, is Base UI's to decide.
    if (opener && before?.isConnected && !opener.contains(before)) return null;
    const target = outOfClosed(opener ?? before ?? null);
    return target?.isConnected ? target : null;
  };
  homes.set(popup, home);

  const giveBack = () => {
    // A press beside it and Tab take the focus on by themselves.
    const active = document.activeElement;
    if (pressedBeside || down === "Tab" || !popup.contains(active)) return;
    const target = home();
    if (!target) return;
    focusUnheard(target, byKey);
    unheard = active;
    if (down !== null && document.activeElement === target) takeRestOf(down);
  };

  let closed = isClosed(popup);
  const watch = new MutationObserver(() => {
    if (isClosed(popup) === closed) return;
    closed = !closed;
    if (closed) {
      giveBack();
      return;
    }
    before = undefined;
    if (unheard) tellBlur(unheard);
    unheard = null;
  });
  watch.observe(popup, { attributeFilter: ["data-closed"] });

  const onFocusIn = ({ relatedTarget }: FocusEvent) => {
    if (closed) return;
    trigger = triggerOf(popup) ?? trigger;
    if (before === undefined && !(relatedTarget instanceof Node && popup.contains(relatedTarget))) {
      before = outOfClosed(relatedTarget instanceof HTMLElement ? relatedTarget : null);
    }
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.type === "keyup" && event.key === down) down = null;
    if (closed) {
      if (event.target instanceof Node && popup.contains(event.target) && wouldAct(event)) {
        stop(event);
      }
    } else if (event.type === "keydown") {
      down = event.key;
      byKey = true;
      pressedBeside = false;
    }
  };
  const onPointerDown = ({ target }: PointerEvent) => {
    if (closed) return;
    byKey = false;
    pressedBeside = !(target instanceof Node && popup.contains(target));
  };

  const keys = ["keydown", "keypress", "keyup"] as const;
  for (const type of keys) window.addEventListener(type, onKey, { capture: true });
  window.addEventListener("pointerdown", onPointerDown, { capture: true });
  popup.addEventListener("focusin", onFocusIn);
  return () => {
    watch.disconnect();
    for (const type of keys) window.removeEventListener(type, onKey, { capture: true });
    window.removeEventListener("pointerdown", onPointerDown, { capture: true });
    popup.removeEventListener("focusin", onFocusIn);
  };
}

/**
 * A popup that is closing takes no more keys, though it is still seen: the `ref` for Base UI's
 * `Popup`, made of the caller's own `ref` and `finalFocus`.
 *
 * Base UI gives the focus back as the popup leaves the page, which is once it has faded. Until then
 * a key would go to the row or the button that had it: Space right after Escape chose the entry
 * just turned down. Here the focus goes back as the popup closes, to where Base UI returns it: the
 * trigger, or what had it before. Base UI finds it there and leaves it, or leaves it wherever the
 * reader has gone on to.
 *
 * Where the caller says where it goes (`finalFocus`: an element, a function, `false`) or it is not
 * sure (a popup opened by a script), the focus stays for Base UI to move, and the closing popup takes no key that would do
 * something. A press goes past it either way: Base UI sees to that.
 */
export function useClosingPopup(
  ref: Ref<HTMLDivElement> | undefined,
  finalFocus: unknown,
): RefCallback<HTMLDivElement> {
  const latest = useRef(finalFocus);
  // In place before the popup is told of the same commit's close, which it hears a moment later.
  useLayoutEffect(() => {
    latest.current = finalFocus;
  });
  const held = useRef<{ popup: HTMLDivElement; end: () => void } | null>(null);
  const hold = useCallback((popup: HTMLDivElement | null) => {
    if (!popup) return;
    const goesOn = held.current?.popup === popup ? held.current : null;
    // Another element in its place (a `render` that changed): the one before is let go of here.
    if (!goesOn) held.current?.end();
    const now = { popup, end: goesOn?.end ?? watchClosing(popup, () => latest.current) };
    held.current = now;
    return () => {
      // A caller's `ref` that is new on every render lets go of the popup and takes it up again in
      // one commit: what is known of it stays.
      queueMicrotask(() => {
        if (held.current !== now) return;
        held.current = null;
        now.end();
      });
    };
  }, []);
  return useCallback((popup) => mergeRefs(hold, ref)(popup), [hold, ref]);
}
