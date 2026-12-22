import type { KeyboardEvent } from "react";

import { itemOfPlace } from "./database-view-context";

/** Base UI's stops for Tab around a popup. They go with it, so nobody has gone on to one. */
const isGuard = (element: Element) => element.hasAttribute("data-base-ui-focus-guard");
const RECORD = "[data-selection-item]:not([data-leaving])";

/**
 * While a popup fades the focus is still in it: Enter right after Escape would save what Escape has
 * given up. Only Tab goes on.
 */
const takesNoKey = (event: KeyboardEvent<HTMLElement>) => {
  if (event.key === "Tab" || !event.currentTarget.hasAttribute("data-closed")) return;
  event.preventDefault();
  event.stopPropagation();
};

/** The record a card or a row stands for. */
const recordOf = (place: HTMLElement) => itemOfPlace(place.dataset.selectionItem ?? "");

/**
 * Where the focus goes as what a value's key has opened closes: back to the key, or, where the key
 * has gone with the value (a card draws none for an empty one) or stands elsewhere now (its record
 * changed columns), to the key the record has for this property, else to the record itself.
 *
 * Base UI returns the focus to its trigger. Where that is no longer on the page it takes the last
 * trigger that is, which is a value of another record: Enter and what is typed would change that.
 *
 * One for each value: `key` is the trigger's ref, `popup` goes on the popup, which also takes no key
 * any more once it is closing.
 */
export function focusHome() {
  let key: HTMLElement | null = null;
  let place: HTMLElement | null = null;
  let view: HTMLElement | null = null;
  let popup: HTMLElement | null = null;
  /** What the focus has left the popup for, and may not have reached yet. */
  let next: Element | null = null;

  const onLeave = ({ relatedTarget }: FocusEvent) => {
    next = relatedTarget instanceof Element && !isGuard(relatedTarget) ? relatedTarget : null;
  };
  const onReturn = () => {
    next = null;
  };

  const toRecord = () => {
    if (!key || !place) return;
    // The key still stands: whether the focus goes back to it was Base UI's to decide.
    if (key.isConnected && !key.closest("[data-leaving]")) return;
    // Someone has taken it meanwhile: the board follows a card it moves.
    const active = document.activeElement;
    if (active !== document.body && active !== key) return;
    // Someone is about to: a press into another field closes the popup while the focus is on its way
    // there, and until it arrives the page has it.
    if (next?.isConnected && !next.closest("[data-leaving]")) return;
    const record = recordOf(place);
    const places = [...(view?.querySelectorAll<HTMLElement>(RECORD) ?? [])].filter(
      (each) => recordOf(each) === record,
    );
    // A record can stand in several columns: the one it was changed in first.
    const at = places.find((each) => each === place) ?? places[0];
    const own = `[data-property="${CSS.escape(key.dataset.property ?? "")}"]`;
    (at?.querySelector<HTMLElement>(own) ?? at)?.focus({ preventScroll: true });
  };

  return {
    // Kept once they are gone: that is when they are asked for.
    key: (element: HTMLElement | null) => {
      if (!element) return;
      key = element;
      place = element.closest<HTMLElement>(RECORD);
      view = element.closest<HTMLElement>('[data-slot="database-view"]');
    },
    popup: {
      ref: (element: HTMLElement | null) => {
        if (!element || element === popup) return;
        popup = element;
        next = null;
        // Captured, to know before Base UI does, which closes the popup on the same event.
        element.addEventListener("focusout", onLeave, true);
        element.addEventListener("focusin", onReturn);
      },
      finalFocus: () => {
        const active = document.activeElement;
        const tabbed = active !== null && isGuard(active);
        // The reader has gone on to something else.
        if (active && active !== document.body && !tabbed && !popup?.contains(active)) return false;
        // What the change draws anew is on the page only after this commit, and a card on its way out
        // of a column says so then. Twice, to come after Base UI's own return to the key.
        queueMicrotask(() => queueMicrotask(toRecord));
        // Tab does not go back to the key: it goes on from it, or to the record once the key has gone.
        return !tabbed && (!place || key?.isConnected === true);
      },
      onKeyDownCapture: takesNoKey,
      // A star takes Space as it is let go.
      onKeyUpCapture: takesNoKey,
    },
  };
}

export type FocusHome = ReturnType<typeof focusHome>;
