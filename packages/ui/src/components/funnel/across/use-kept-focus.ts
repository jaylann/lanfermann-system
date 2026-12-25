import { type RefObject, useEffect } from "react";

const isDrawn = (element: Element) => element.checkVisibility();

/**
 * The same key or link in another figure of the river: of those that say the same, the one in the same
 * place. A share is told by its place alone, as it has more words where the river runs down; who
 * leaves stands in another order from figure to figure, so a link is told by what it says and where it
 * leads.
 */
function twinOf(key: HTMLElement, from: Element, to: Element): HTMLElement | undefined {
  const { tagName, textContent } = key;
  const { slot } = key.dataset;
  const same = (figure: Element) =>
    [...figure.querySelectorAll<HTMLElement>(tagName)].filter(
      (each) =>
        each.dataset.slot === slot &&
        each.getAttribute("href") === key.getAttribute("href") &&
        (slot === "funnel-river-way" || each.textContent === textContent),
    );
  return same(to)[same(from).indexOf(key)];
}

/**
 * Keeps the keyboard's place as the river changes its form. Its figures are all in the page and CSS
 * shows one, so the key that has the focus is gone once its place gets narrower or wider, and with it
 * the focus: most of all where the press itself opens a pane beside the river. The same key in the
 * figure that is shown then takes the focus over, and the page does not scroll. Nothing happens where
 * the focus was not in the river.
 */
export function useKeptFocus(river: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = river.current;
    if (!root) return;
    const page = root.ownerDocument;
    // It may stand on a key since before the page's script ran.
    const { activeElement: early } = page;
    /** What had the focus last, until the reader leaves it: the browser may have taken it already. */
    let last = early instanceof HTMLElement && root.contains(early) ? early : null;
    const focused = ({ target }: FocusEvent) => {
      last = target instanceof HTMLElement ? target : null;
    };
    const left = ({ relatedTarget }: FocusEvent) => {
      // A key that is gone was not left, nor is one while the reader is in another window.
      const isTaken = relatedTarget === null && last !== null && !isDrawn(last);
      if (!isTaken && page.activeElement !== last) last = null;
    };
    const observer = new ResizeObserver(() => {
      if (!last || isDrawn(last)) return;
      const key = last;
      last = null;
      const { activeElement } = page;
      if (activeElement && activeElement !== page.body && activeElement !== key) return;
      const figures = [...root.children];
      const [from, to] = [figures.find((each) => each.contains(key)), figures.find(isDrawn)];
      if (from && to) twinOf(key, from, to)?.focus({ preventScroll: true });
    });
    root.addEventListener("focusin", focused);
    root.addEventListener("focusout", left);
    observer.observe(root);
    return () => {
      root.removeEventListener("focusin", focused);
      root.removeEventListener("focusout", left);
      observer.disconnect();
    };
  }, [river]);
}
