"use client";

import {
  createContext,
  type FocusEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import type { Step } from "./gap";

/** The keys of a `Shortfall` by the element each one is, with the keys of the steps it stands for. */
type Keys = Map<HTMLElement, readonly string[]>;

const KeysContext = createContext<Keys>(new Map());

/**
 * Knows every key of a `Shortfall`, also those of the widths it does not have now, so that the focus
 * finds its way where one key takes the place of another.
 */
export function KeyRing({ children }: { children: ReactNode }) {
  const [keys] = useState<Keys>(() => new Map());
  return <KeysContext value={keys}>{children}</KeysContext>;
}

export const isSeen = (element: Element) => element.getClientRects().length > 0;

/** The key that is there now for as many of these steps as one has, and for as few others as can be. */
export function seenKey(keys: Keys, steps: readonly string[]): HTMLElement | undefined {
  let found: { element: HTMLElement; has: number; of: number } | undefined;
  for (const [element, own] of keys) {
    const has = steps.filter((step) => own.includes(step)).length;
    if (has === 0 || !isSeen(element)) continue;
    if (!found || has > found.has || (has === found.has && own.length < found.of))
      found = { element, has, of: own.length };
  }
  return found?.element;
}

/** The same, to be asked for when the focus has to go somewhere. */
export function useSeenKey() {
  const keys = useContext(KeysContext);
  return useCallback((steps: readonly string[]) => seenKey(keys, steps), [keys]);
}

/**
 * Makes a key known by the steps it stands for, and hands its focus on. A pick may open a pane beside
 * the part, whose box then grows narrower, and the key that was pressed goes with its layout; or new data
 * has no use for it. A browser drops the focus to the page then, and says nothing. So the key is watched
 * while it has the focus, also past its end, and what it stood for last is kept for that.
 */
export function useKey(steps: readonly Step[]) {
  const keys = useContext(KeysContext);
  const ref = useRef<HTMLButtonElement>(null);
  const watch = useRef<ResizeObserver>(undefined);
  const own = useRef<readonly string[]>([]);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    own.current = steps.map(({ key }) => key);
    keys.set(element, own.current);
    return () => void keys.delete(element);
  }, [keys, steps]);

  const handOn = useCallback(
    (element: HTMLElement, focusVisible?: boolean) => {
      // Not where someone, or the pane that opened, has put it by now.
      const { activeElement, body } = element.ownerDocument;
      if (activeElement !== element && activeElement !== body) return;
      seenKey(keys, own.current)?.focus({ preventScroll: true, focusVisible });
    },
    [keys],
  );
  const onFocus = ({ currentTarget: element }: FocusEvent<HTMLElement>) => {
    const shown = element.matches(":focus-visible");
    watch.current?.disconnect();
    watch.current = new ResizeObserver(() => {
      if (isSeen(element)) return;
      watch.current?.disconnect();
      handOn(element, shown);
    });
    watch.current.observe(element);
  };
  // A key that goes loses the focus as well, in some browsers before it is seen that it has gone.
  const onBlur = ({ currentTarget }: FocusEvent<HTMLElement>) => {
    if (isSeen(currentTarget)) watch.current?.disconnect();
  };
  return { ref, handOn, onFocus, onBlur };
}
