"use client";

import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { useTouchElsewhere } from "@/internal/chart/cell-reading";
import { useSaid } from "@/internal/chart/use-details";
import { clickWithKeys } from "@/internal/link-click";

import { calledOf, type ImpactActive, type PlacedEvent } from "./impact";
import type { View } from "./impact-parts";

/** What is read: an event that moved the figure, or those that share a mark, by their `id`. */
export type Reading = { key: string; ids: readonly string[]; by: ImpactActive["by"] };

/** Whether both are the same event read in the same way, or both nothing. */
const sameReading = (a: Reading | null, b: Reading | null) => a?.key === b?.key && a?.by === b?.by;

/** What the pointer or a finger is on, and what the keys led to. */
type Pointing = { pointed: Reading | null; led: Reading | null };

/** For the rows of a list: the one that is read, or null as a mouse leaves it. */
export type OnRead = (event: PlacedEvent | null, by: "mouse" | "touch") => void;

/** The `data-slot` of a row of a list that is read. */
export const ROW = "impact-list-row";

/** What the figure tells the page of what is read, and what the page says is open or read elsewhere. */
export type Linked = {
  active: string | null;
  onActiveChange?: (active: ImpactActive | null) => void;
};

/** The events that are read; none where one of them is gone from the list. */
export function eventsOf({ impact }: View, { ids }: Reading): readonly PlacedEvent[] {
  const own = [...impact.moved, ...impact.others].filter(({ id }) => ids.includes(id));
  return own.length === ids.length ? own : [];
}

/** An event as the keys say it: what it was, when, and what it brought. */
const sentenceOf = (view: View, event: PlacedEvent) =>
  `${view.nameOf(event)}, ${view.daysOf(event)}: ${view.openOf(event)}${view.said(event.amount)}`;

/** The keys that lead to the next one and to the one before: a drawing of rows has those up and down too. */
const KEYS = {
  across: { next: ["ArrowRight"], back: ["ArrowLeft"] },
  down: { next: ["ArrowRight", "ArrowDown"], back: ["ArrowLeft", "ArrowUp"] },
};

/**
 * What the pointer, a finger or the keys are on, in a drawing whose parts name their event with
 * `data-event`. The pointer comes first while it is on something, then what the keys led to.
 */
export function useReading(
  view: View,
  {
    order,
    keys,
    linked: { active, onActiveChange },
    markAt = eventAt,
  }: {
    /** The events the keys go through. */
    order: readonly PlacedEvent[];
    keys: keyof typeof KEYS;
    linked: Linked;
    /** The keys of the events whose mark lies under the pointer. */
    markAt?: (event: PointerEvent<HTMLElement>, view: View) => readonly number[];
  },
) {
  const box = useRef<HTMLDivElement>(null);
  const [pointed, setPointed] = useState<Reading | null>(null);
  const [led, setLed] = useState<Reading | null>(null);
  const [said, say] = useSaid(view.masked);
  const gone = (one: Reading | null) => one !== null && eventsOf(view, one).length === 0;
  const read = [pointed, led].find((one) => one && !gone(one)) ?? null;
  /** What a finger had read before it came down: only the second press on a chip follows its link. */
  const before = useRef<string>(undefined);

  // One whose event is gone is read no longer, also when the event comes back.
  const [lost, setLost] = useState(0);
  if (gone(pointed) || gone(led)) {
    if (gone(pointed)) setPointed(null);
    if (gone(led)) setLed(null);
    if (gone(pointed ?? led)) setLost(lost + 1);
  }
  const activeOf = (one: Reading): ImpactActive => {
    const [first, ...more] = eventsOf(view, one);
    const events = [first!, ...more].map(({ own }) => own);
    return { key: calledOf(first!), event: first!.own, events, by: one.by };
  };
  const tellLost = useEffectEvent(() => onActiveChange?.(read && activeOf(read)));
  useEffect(() => {
    if (lost > 0) tellLost();
  }, [lost]);

  /**
   * Whether what this figure tells comes back to it as `active`: `undefined` while that is not known.
   * `null` once `active` has named what is read. Where it had named what was read before this, that
   * one's key: `active` may still say it, and says nothing of another figure with it.
   */
  const [shared, setShared] = useState<string | null>();
  const named = read !== null && activeOf(read).key === active;
  // Where figures share what is read and it is another one by now, this one is done, and tells nobody.
  if (named && shared !== null) setShared(null);
  else if (read && !named && active !== null && shared !== undefined && shared !== active) {
    setShared(undefined);
    setPointed(null);
    setLed(null);
  }
  // What is read by now: a pointer may come and leave again before the figure is drawn anew.
  const latest = useRef<Pointing>({ pointed: null, led: null });
  useLayoutEffect(() => {
    latest.current = { pointed, led };
  });
  /**
   * Reads what the pointer or a finger is on, or what the keys led to, and tells of another one, and
   * of the same one read in another way.
   */
  const turn = (to: Partial<Pointing>) => {
    const was = latest.current;
    const now = { ...was, ...to };
    latest.current = now;
    setPointed(now.pointed);
    setLed(now.led);
    const next = now.pointed ?? now.led;
    if (sameReading(next, was.pointed ?? was.led)) return;
    // What another figure tells may be drawn together with this, and this one is then never named.
    setShared(named ? active : undefined);
    onActiveChange?.(next && activeOf(next));
  };

  const readingOf = (events: readonly PlacedEvent[], by: Reading["by"]): Reading | null => {
    const ids = events.map(({ id }) => id);
    return ids.length > 0 ? { key: ids.join("|"), ids, by } : null;
  };
  const point = (events: readonly PlacedEvent[], by: Reading["by"]) => {
    const next = readingOf(events, by);
    if (!sameReading(next, latest.current.pointed)) turn({ pointed: next });
  };
  const pointAt = (event: PointerEvent<HTMLElement>) => {
    const own = markAt(event, view);
    const { moved, others } = view.impact;
    point(
      own.length > 0 ? [...moved, ...others].filter(({ key }) => own.includes(key)) : [],
      event.pointerType === "mouse" ? "mouse" : "touch",
    );
  };

  // What a finger reads stays until it presses somewhere else. A press on a row of the list may be the
  // start of a scroll: only a tap there reads another one.
  useTouchElsewhere(box, pointed?.by === "touch", ({ target }) => {
    const row = target instanceof Element && target.closest(`[data-slot="${ROW}"]`);
    if (row && row.closest("figure") === box.current?.closest("figure")) return;
    turn({ pointed: null });
  });

  const plot = {
    ref: box,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") return;
      before.current = read?.key;
      pointAt(event);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") pointAt(event);
    },
    onPointerLeave: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") point([], "mouse");
    },
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      if (pointed?.by !== "touch" || before.current === pointed.key) return;
      before.current = pointed.key;
      event.preventDefault();
      event.stopPropagation();
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget || order.length === 0) return;
      const last = order.length - 1;
      const now = order.findIndex(({ id }) => id === read?.ids[0]);
      const { next, back } = KEYS[keys];
      const to = next.includes(event.key)
        ? Math.min(last, now + 1)
        : back.includes(event.key)
          ? Math.max(0, now === -1 ? last : now - 1)
          : { Home: 0, End: last }[event.key];
      if (to !== undefined) {
        event.preventDefault();
        turn({ pointed: null, led: readingOf([order[to]!], "keys") });
        say(sentenceOf(view, order[to]!));
      } else if (event.key === "Escape" && read) {
        event.preventDefault();
        turn({ pointed: null, led: null });
      } else if (event.key === "Enter" && now !== -1) {
        const link = event.currentTarget.querySelector<HTMLAnchorElement>(
          `[data-event="${order[now]!.key}"] a[href]`,
        );
        if (!link) return;
        event.preventDefault();
        clickWithKeys(link, event);
      }
    },
    onBlur: () => led && turn({ led: null }),
  };
  return {
    read,
    said,
    plot,
    /** For a list beside the drawing, whose rows are read as their marks are. */
    onRead: ((event, by) => point(event ? [event] : [], by)) satisfies OnRead,
  };
}

/** The event of the mark that is under the pointer itself. */
export function eventAt({ target }: PointerEvent<HTMLElement>): readonly number[] {
  const own = (target as Element).closest<HTMLElement>("[data-event]");
  return own ? [Number(own.dataset.event)] : [];
}
