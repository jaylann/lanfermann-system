"use client";

import { useMemo, useSyncExternalStore } from "react";

/** What says someone is at the controls: a pointer that moves, a press or a touch, a key. */
const EVENTS = ["pointermove", "pointerdown", "keydown"] as const;

export type ActivityOptions = {
  /**
   * Active before anything has happened, so controls that hide are seen once when the page
   * opens (the default). False keeps them hidden until the first move or `wake`.
   */
  initial?: boolean;
  /**
   * Whether a pointer move, a press, a touch or a key anywhere in the window counts (the
   * default). False leaves it to `wake`, for a page that decides what counts itself: a
   * clicker's steps should not bring the controls back over a slide.
   */
  listen?: boolean;
};

/** Whether someone is at the controls, in the shape `useSyncExternalStore` asks for. */
export type ActivityStore = {
  /** Starts the count and the listening for the first listener, ends both with the last. */
  subscribe: (notify: () => void) => () => void;
  getSnapshot: () => boolean;
  /** Says someone is there: active again, for another `ms` from now. */
  wake: () => void;
};

/** The store behind `useActivity`, for one component. */
export function activityStore(
  ms: number,
  { initial = true, listen = true }: ActivityOptions = {},
): ActivityStore {
  let active = initial;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  function set(next: boolean) {
    if (active === next) return;
    active = next;
    for (const notify of listeners) notify();
  }

  function count() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      set(false);
    }, ms);
  }

  function wake() {
    // Before the first listener or after the last one it is only noted: nothing counts down
    // for a component that is not on screen. The first listener starts the count.
    if (listeners.size > 0) count();
    set(true);
  }

  return {
    subscribe(notify) {
      listeners.add(notify);
      if (listeners.size === 1) {
        if (active) count();
        if (listen) for (const name of EVENTS) window.addEventListener(name, wake);
      }
      return () => {
        listeners.delete(notify);
        if (listeners.size > 0) return;
        clearTimeout(timer);
        timer = undefined;
        if (listen) for (const name of EVENTS) window.removeEventListener(name, wake);
      };
    },
    getSnapshot: () => active,
    wake,
  };
}

/**
 * Whether someone is at the controls: true from a pointer move, a press, a touch or a key
 * anywhere in the window until `ms` have passed without one. For controls that step aside while
 * nobody uses them, over a picture, a video or a slide that is presented (the player's bar
 * leaves after 2.5 seconds). `wake` says someone is there from anything else, such as a move
 * the page handled itself, and starts the count again.
 *
 * Active at first (`initial`), on the server and in the browser's first render alike, so the
 * page does not change as it hydrates; a new `ms` starts over from there. The count runs only
 * while the component is on screen, and its timer goes with it.
 */
export function useActivity(
  ms: number,
  { initial = true, listen = true }: ActivityOptions = {},
): readonly [active: boolean, wake: () => void] {
  const store = useMemo(() => activityStore(ms, { initial, listen }), [ms, initial, listen]);
  const active = useSyncExternalStore(store.subscribe, store.getSnapshot, () => initial);
  return [active, store.wake] as const;
}
