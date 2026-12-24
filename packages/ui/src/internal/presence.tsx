"use client";

import {
  type ComponentProps,
  type RefObject,
  type TransitionEvent,
  useEffect,
  useState,
} from "react";

import { cn } from "@/lib/cn";

/**
 * Whether a list has stood for a frame. Page load does not animate: what is there when a list
 * first shows stands still, and only what joins afterwards comes in. Put the result on the list
 * as `data-live` and gate the entrance with `in-data-live:starting:*`.
 */
export function useLive(): boolean {
  const [live, setLive] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setLive(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return live;
}

/**
 * `useLive` for a part that must stay server-safe (it takes functions as props, so it cannot be
 * a client component itself): a box of `display: contents` around its parts that turns
 * `data-live` a frame after it first showed. The parts gate their entrance with
 * `in-data-live:starting:*`, so what stands there when the page opens stands still and only
 * what joins later comes in. Being `contents`, it adds no box: the parts stay the items of the
 * part's own flex or grid, and `first:` counts among them.
 */
export function LiveContents({ className, ...props }: ComponentProps<"span">) {
  const live = useLive();
  return <span data-live={live || undefined} className={cn("contents", className)} {...props} />;
}

/** One place of a row or a list: what stands in it, and whether that is on its way out. */
export type Place<Item> = {
  item: Item;
  key: string;
  leaving: boolean;
  /**
   * New since the owner's list last changed. An entrance gated on it (`data-joining`) plays for
   * what joins and not for what React only moves: a moved element is put into the page again,
   * and `@starting-style` would fade it in from nothing as if it were new.
   */
  joining: boolean;
};

/**
 * Something its owner has stopped rendering, kept until it has left, and where it stands: after
 * the place with the key `after` that its owner still holds, or first (`null`).
 */
export type Leaver<Item> = { item: Item; key: string; after: string | null };

/**
 * What leaves when the owner's list changes: every place drawn last whose key the owner no
 * longer holds, each after the nearest place before it that stays. What was leaving already
 * keeps its order among them, so two that go one after the other stand as they stood. (Kept by
 * an index in the owner's list, the second would land before the first, and React would move
 * the first: a moved element loses its running fade.)
 */
export function leaversAfter<Item>(
  drawn: readonly Place<Item>[],
  stays: ReadonlySet<string>,
): Leaver<Item>[] {
  const leavers: Leaver<Item>[] = [];
  let after: string | null = null;
  for (const place of drawn) {
    if (stays.has(place.key)) after = place.key;
    else leavers.push({ item: place.item, key: place.key, after });
  }
  return leavers;
}

/** The places to draw: the owner's items in its order, each leaver after its place. */
export function arrange<Item>(
  items: readonly Item[],
  keys: readonly string[],
  leavers: readonly Leaver<Item>[],
  joining: (key: string) => boolean = () => false,
): Place<Item>[] {
  const after = new Map<string | null, Place<Item>[]>();
  for (const { item, key, after: anchor } of leavers) {
    const place = { item, key, leaving: true, joining: false };
    after.set(anchor, [...(after.get(anchor) ?? []), place]);
  }
  const take = (anchor: string | null) => {
    const found = after.get(anchor) ?? [];
    after.delete(anchor);
    return found;
  };
  const places: Place<Item>[] = take(null);
  items.forEach((item, index) => {
    const key = keys[index] ?? "";
    places.push({ item, key, leaving: false, joining: joining(key) }, ...take(key));
  });
  // A leaver whose place has gone too (it cannot, while the owner's list stands) goes last.
  for (const rest of after.values()) places.push(...rest);
  return places;
}

/** What a `usePresence` drew last: the owner's list, what is leaving it and what joined it. */
type Shown<Item> = {
  before: readonly Item[];
  leavers: readonly Leaver<Item>[];
  joined: ReadonlySet<string>;
};

/**
 * The items of a row, and with them those that were just taken out of it: what its owner removes
 * is kept where it stood until it has left, so it can fade and its place can close. The owner's
 * list is already without it; only the picture lags.
 *
 * Draw every place with `placeProps`, inside the box of `boxRef`: a place says when its
 * transition has ended, and the hook finds the places that never started one.
 *
 * Hand it the same array for as long as nothing changed: memoise a list made from `children`
 * on `children`. The hook keeps the list as it was last drawn, so what leaves goes as it last
 * looked (a file removed mid-upload, not as it stood when the list last gained or lost one),
 * and a new array every render would never let it settle.
 */
export function usePresence<Item>(
  items: readonly Item[],
  keyOf: (item: Item) => string,
  boxRef: RefObject<HTMLElement | null>,
) {
  // What was drawn last, kept as one: React may drop an update made while rendering when an
  // older one is still waiting (it rebases on the state before), and then the owner's list as
  // it was comes back with the leavers as they were, so the change is simply found again.
  // Kept apart, the list would stay new and a leaver found by it would be lost.
  const [shown, setShown] = useState<Shown<Item>>(() => ({
    before: items,
    leavers: [],
    joined: new Set(),
  }));

  // Compared while rendering, as React asks for state that follows a prop.
  const keys = items.map(keyOf);
  let { before, leavers, joined } = shown;
  if (before !== items) {
    const was = before.map(keyOf);
    if (was.join("\n") !== keys.join("\n")) {
      // What comes back while it is leaving is simply there again.
      leavers = leaversAfter(arrange(before, was, leavers), new Set(keys));
      const known = new Set(was);
      joined = new Set(keys.filter((key) => !known.has(key)));
    }
    before = items;
    setShown({ before, leavers, joined });
  }

  // A place says when its transition has ended (`left`). Where none runs at all, nothing would
  // ever say so: a frame after something was marked as leaving, whatever is not moving is
  // dropped. It is asked of the place and not timed, so a transition that is held is waited for.
  useEffect(() => {
    if (leavers.length === 0) return;
    const frame = requestAnimationFrame(() => {
      const moving = new Set<string | undefined>();
      boxRef.current?.querySelectorAll<HTMLElement>("[data-leaving][data-key]").forEach((place) => {
        if (place.getAnimations().length > 0) moving.add(place.dataset.key);
      });
      // Nothing to drop is not sent: an update that changes nothing still waits in React's queue.
      if (leavers.every(({ key }) => moving.has(key))) return;
      setShown((old) => ({ ...old, leavers: old.leavers.filter(({ key }) => moving.has(key)) }));
    });
    return () => cancelAnimationFrame(frame);
  }, [leavers, boxRef]);

  const left = (key: string) =>
    setShown((old) => ({ ...old, leavers: old.leavers.filter((leaver) => leaver.key !== key) }));

  const places = arrange(items, keys, leavers, (key) => joined.has(key));
  return { places, left };
}

/** Whether a transition of `property` runs on the element itself. */
const runs = (element: Element, property: string) =>
  element
    .getAnimations()
    .some((running) => "transitionProperty" in running && running.transitionProperty === property);

/**
 * For a place that has left once one property of it has arrived (its height, while its names
 * have faded before): whichever of its transitions ends, the place has left if none of `property`
 * runs. The end of that one alone is not enough to wait for: it may have come before the place
 * was taken out, with another transition still on its way, and would never come again.
 */
export function onceStill(
  property: string,
  handler: (event: TransitionEvent<HTMLElement>) => void,
): (event: TransitionEvent<HTMLElement>) => void {
  return (event) => {
    if (!runs(event.currentTarget, property)) handler(event);
  };
}

/**
 * What every place carries: its key, whether it is leaving, and the two events that say it has
 * left. What has left the owner's list can no longer be pressed or focused (`inert`).
 *
 * A place taken out while it still comes in turns round: its entrance is cancelled, and its way
 * out runs in the entrance's place. That cancel comes when the place is already leaving and does
 * not say that it has left. Only the same property is asked, not whether anything runs: a glide
 * may outlast the fade that says a place has left (`onFaded`).
 */
export function placeProps(place: Place<unknown>, left: (key: string) => void) {
  const ended = (event: TransitionEvent<HTMLElement>) => {
    if (!place.leaving || event.target !== event.currentTarget) return;
    // React names the property for `transitionend` only; for a transition that was cancelled just
    // the browser's own event does.
    if (!runs(event.currentTarget, event.nativeEvent.propertyName)) left(place.key);
  };
  return {
    "data-key": place.key,
    "data-leaving": place.leaving ? "" : undefined,
    inert: place.leaving,
    onTransitionEnd: ended,
    onTransitionCancel: ended,
  };
}
