"use client";

import { type FocusEvent, type RefObject, useCallback, useEffect, useRef, useState } from "react";

/**
 * How long the focus may be gone before a view counts as left, in ms: a popup that closes gives
 * it back to its value a moment later, as a field does that is taken away with Enter.
 */
const LETTING_GO = 150;

/**
 * Whether someone is at work in the view: the focus is in it, a popup stands open from one of
 * its parts, or the focus is in such a popup that is just closing. `drawn` says that the view's
 * box is on the page; `onFocus` goes on it (as `onFocusCapture`), since React hands it the focus
 * of its popups too, which stand elsewhere in the document.
 */
function useInHand(box: RefObject<HTMLElement | null>, drawn: boolean) {
  const [held, setHeld] = useState(false);
  const last = useRef<Element | null>(null);
  const onFocus = useCallback((event: FocusEvent) => {
    last.current = event.target;
  }, []);
  useEffect(() => {
    const view = box.current;
    if (!view) return;
    const isInHand = () => {
      const { activeElement } = document;
      return (
        (activeElement !== null && activeElement === last.current) ||
        view.contains(activeElement) ||
        view.querySelector("[data-popup-open]") !== null
      );
    };
    let timer: number | undefined;
    const settle = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setHeld(isInHand()), LETTING_GO);
    };
    const look = () => {
      settle();
      // Taken at once: what is typed or ticked next must find it held.
      if (isInHand()) setHeld(true);
    };
    settle();
    // On the page, not the view: the focus of a part that is taken away can leave without a word,
    // and is noticed when it comes up somewhere else, or at the next press.
    document.addEventListener("focusin", look);
    document.addEventListener("focusout", look);
    document.addEventListener("pointerdown", look, true);
    const popups = new MutationObserver(look);
    popups.observe(view, { subtree: true, attributes: true, attributeFilter: ["data-popup-open"] });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("focusin", look);
      document.removeEventListener("focusout", look);
      document.removeEventListener("pointerdown", look, true);
      popups.disconnect();
    };
  }, [box, drawn]);
  return { held, onFocus };
}

/**
 * How a view's columns are drawn, kept while someone is at work in it. A value that gets wider,
 * by their own hand or someone else's, could otherwise take the column away they are in, and
 * with it the focus and the place its menu stands at. The new `fit` comes once they have left,
 * or at once where `layout` is another: other columns, another order, other widths. (Another view
 * is drawn anew, with a fit of its own.) `onFocus` goes on the view's box.
 */
export function useHeldFit<Fit>(
  box: RefObject<HTMLElement | null>,
  drawn: boolean,
  fit: Fit,
  layout: string,
): { fit: Fit; onFocus: (event: FocusEvent) => void } {
  const inHand = useInHand(box, drawn);
  const [kept, setKept] = useState({ fit, layout });
  const held = inHand.held && kept.layout === layout;
  if (!held && (kept.fit !== fit || kept.layout !== layout)) setKept({ fit, layout });
  return { fit: held ? kept.fit : fit, onFocus: inHand.onFocus };
}
