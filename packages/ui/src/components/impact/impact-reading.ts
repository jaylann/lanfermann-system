"use client";

import { type KeyboardEvent, type MouseEvent, type PointerEvent, useRef, useState } from "react";

import { useTouchElsewhere } from "@/internal/chart/cell-reading";
import { useSaid } from "@/internal/chart/use-details";
import { clickWithKeys } from "@/internal/link-click";

import type { PlacedEvent } from "./impact";
import type { View } from "./impact-parts";

/** What is read: an event that moved the figure, or those that share a mark, by their `id`. */
export type Reading = { key: string; ids: readonly string[]; by: "mouse" | "touch" | "keys" };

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
    markAt = eventAt,
  }: {
    /** The events the keys go through. */
    order: readonly PlacedEvent[];
    keys: keyof typeof KEYS;
    /** The keys of the events whose mark lies under the pointer. */
    markAt?: (event: PointerEvent<HTMLElement>, view: View) => readonly number[];
  },
) {
  const box = useRef<HTMLDivElement>(null);
  const [pointed, setPointed] = useState<Reading | null>(null);
  const [led, setLed] = useState<Reading | null>(null);
  const [said, say] = useSaid(view.masked);
  const read = [pointed, led].find((one) => one && eventsOf(view, one).length > 0) ?? null;
  /** What a finger had read before it came down: only the second press on a chip follows its link. */
  const before = useRef<string>(undefined);

  const readingOf = (events: readonly PlacedEvent[], by: Reading["by"]): Reading | null => {
    const ids = events.map(({ id }) => id);
    return ids.length > 0 ? { key: ids.join("|"), ids, by } : null;
  };
  const point = (events: readonly PlacedEvent[], by: Reading["by"]) => {
    const next = readingOf(events, by);
    if (next?.key !== pointed?.key || next?.by !== pointed?.by) setPointed(next);
  };
  const pointAt = (event: PointerEvent<HTMLElement>) => {
    const own = markAt(event, view);
    const { moved, others } = view.impact;
    point(
      own.length > 0 ? [...moved, ...others].filter(({ key }) => own.includes(key)) : [],
      event.pointerType === "mouse" ? "mouse" : "touch",
    );
  };

  // What a finger reads stays until it presses somewhere else.
  useTouchElsewhere(box, pointed?.by === "touch", () => setPointed(null));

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
      if (event.pointerType === "mouse") setPointed(null);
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
        setPointed(null);
        setLed(readingOf([order[to]!], "keys"));
        say(sentenceOf(view, order[to]!));
      } else if (event.key === "Escape" && read) {
        event.preventDefault();
        setPointed(null);
        setLed(null);
      } else if (event.key === "Enter" && now !== -1) {
        const link = event.currentTarget.querySelector<HTMLAnchorElement>(
          `[data-event="${order[now]!.key}"] a[href]`,
        );
        if (!link) return;
        event.preventDefault();
        clickWithKeys(link, event);
      }
    },
    onBlur: () => setLed(null),
  };
  return {
    read,
    said,
    plot,
    /** For a list beside the drawing, whose rows are read as their marks are. */
    onRead: (event: PlacedEvent | null) => point(event ? [event] : [], "mouse"),
  };
}

/** The event of the mark that is under the pointer itself. */
export function eventAt({ target }: PointerEvent<HTMLElement>): readonly number[] {
  const own = (target as Element).closest<HTMLElement>("[data-event]");
  return own ? [Number(own.dataset.event)] : [];
}
