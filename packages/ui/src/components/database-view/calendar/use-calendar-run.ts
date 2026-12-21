"use client";

import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";

import { addDays, daysBetween, monthInSight } from "./calendar-time";

const REDUCED = "(prefers-reduced-motion: reduce)";
/** The least height of a month's row, in px: `min-h-36`, and `min-h-14` where the box is narrow. */
const MIN_ROW = { wide: 144, narrow: 56 } as const;
/** A box never shows more rows than a month has weeks. */
const MAX_ROWS = 6;
/** A scroll has come to rest when no scroll event came for this long. */
const REST_MS = 150;
/** How long a scroll the calendar started may take to send its first event. */
const GUIDE_MS = 500;

/**
 * How many rows of weeks a box of `height` px has in sight: as many as fit at their least
 * height, at least one and at most six. Each row is then the box's height divided by them, so
 * the rows fill the box exactly and every row's edge is a place to rest on.
 */
export function rowsThatFit(height: number, narrow: boolean): number {
  const least = narrow ? MIN_ROW.narrow : MIN_ROW.wide;
  if (!(height > 0)) return 1;
  return Math.max(1, Math.min(MAX_ROWS, Math.floor(height / least)));
}

/**
 * The day a scrolled month keeps as its own where the one it had has left its rows: the first
 * day in sight of the month that fills most of them.
 */
export function dayInSight(first: string, weeks: number): string {
  const start = `${monthInSight(first, weeks)}-01`;
  return start >= first ? start : first;
}

export type UseCalendarRunOptions = {
  /** The box the run scrolls in. */
  box: RefObject<HTMLElement | null>;
  /** The way the run goes: a grid's days sideways (`x`), a month's weeks down (`y`). */
  axis: "x" | "y";
  /** The first day of the first step in sight: a grid's first day, a month's first Monday. */
  first: string;
  /** How many days a step is: a day's column `1`, a week's row `7`. */
  days: 1 | 7;
  /** How many steps are drawn out of sight before the first in sight (and as many after). */
  beyond: number;
  /** A step's size along the axis in px, read from the box as it stands. */
  size: (box: HTMLElement) => number;
  /** Called before the box is placed anew: when it is first drawn and when its size changes. */
  measure?: (box: HTMLElement) => void;
  /** What a step's size depends on beside the box's own size: placed anew when it changes. */
  layout?: string | number | boolean;
  /**
   * Whether a scroll on its way is told before it rests, for the step now first in sight: a
   * month, whose title follows the month in sight.
   */
  hurry?: (first: string) => boolean;
  /** Says that the steps in sight now start at `first`. */
  tell: (first: string) => void;
};

/**
 * Scrolls a calendar's days as Apple's does: an endless run of steps (a grid's days side by
 * side, a month's weeks one under the other) in a box the browser scrolls itself, by a wheel,
 * two fingers or a finger on a phone, with its own momentum, and brings to rest on a step's
 * edge by scroll snapping. Nothing here follows a finger or decides where a swipe ends: the
 * platform's physics do, which is why a swipe is one movement that ends on an edge.
 *
 * Only the steps in sight and `beyond` more on each side are drawn, counted from the first in
 * sight (`first`), which stands `beyond` steps into the box. Once a scroll has come to rest the
 * step at the box's start is told to the calendar as the new `first`, the steps are drawn anew
 * around it, and the box is scrolled back by as much in the same frame, so the same days stay
 * where they were and there is always as much to scroll into. A long scroll does the same on
 * its way where the box nears the end of what is drawn (or `hurry` says so). So React draws
 * the days once per rest, never per scroll event.
 *
 * Where `first` changes by another hand (back and on, „Heute“, a day beyond the steps in
 * sight), the box keeps the days it showed and scrolls to the new first step, smoothly, or at
 * once under reduced motion; a step further than what is drawn starts from its edge.
 */
export function useCalendarRun({
  box,
  axis,
  first,
  days,
  beyond,
  size,
  measure,
  layout,
  hurry,
  tell,
}: UseCalendarRunOptions): void {
  /** The first `first` this hook has told the calendar: its arrival is no step to scroll to. */
  const own = useRef<string | null>(null);
  /** Whether the box scrolls to a step the calendar asked for: nothing is told on the way. */
  const guided = useRef(false);
  const timer = useRef(0);
  /**
   * How far the box was scrolled when it was last heard of. The steps drawn anew are placed
   * from this, not from what the box says afterwards: a browser may by then have moved it
   * itself, to stay on the step it had snapped to.
   */
  const at = useRef(0);

  const latest = useRef({ first, days, beyond, size, measure, hurry, tell });
  useLayoutEffect(() => {
    latest.current = { first, days, beyond, size, measure, hurry, tell };
  });

  const read = (node: HTMLElement) => (axis === "x" ? node.scrollLeft : node.scrollTop);
  const write = (node: HTMLElement, to: number) => {
    if (axis === "x") node.scrollLeft = to;
    else node.scrollTop = to;
    at.current = read(node);
  };

  /** The step at the box's start, and the day it starts on. */
  const startOf = (node: HTMLElement): { index: number; first: string } | null => {
    const now = latest.current;
    const step = now.size(node);
    if (!(step > 0)) return null;
    const index = Math.round(read(node) / step);
    return { index, first: addDays(now.first, (index - now.beyond) * now.days) };
  };

  const say = (node: HTMLElement, next: string) => {
    // Told already and on its way (a page that keeps the day may take a moment).
    if (next === latest.current.first || next === own.current) return;
    own.current = next;
    at.current = read(node);
    // At once: the steps are drawn anew and the box set back before the next scroll event.
    flushSync(() => latest.current.tell(next));
  };

  const rest = () => {
    const node = box.current;
    if (!node) return;
    // Quiet, but between two steps: fingers hold the box there, or the browser has yet to
    // bring it to an edge. Drawing the steps anew now would set the box's place by script,
    // which ends the hold and lets the snap jump. It is asked again once it stands on an edge.
    const step = latest.current.size(node);
    if (step > 0 && Math.abs(read(node) - Math.round(read(node) / step) * step) > 1) {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(rest, REST_MS);
      return;
    }
    guided.current = false;
    const start = startOf(node);
    if (start) say(node, start.first);
  };

  // The box is drawn, or has another size: the first step in sight stands at its start.
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const place = () => {
      const now = latest.current;
      now.measure?.(node);
      const step = now.size(node);
      if (step > 0 && !guided.current) write(node, now.beyond * step);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(node);
    return () => observer.disconnect();
    // The box stands for as long as the span does; what changes is read from `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beyond, layout]);

  // The first step in sight has changed: the days stay where they were, and where the change
  // was not this hook's own the box scrolls on to the new first step.
  const was = useRef(first);
  useLayoutEffect(() => {
    const before = was.current;
    was.current = first;
    const node = box.current;
    if (!node || before === first || before === "" || first === "") return;
    const step = size(node);
    if (!(step > 0)) return;
    const home = beyond * step;
    const kept = at.current - (daysBetween(before, first) / days) * step;
    if (own.current === first) {
      own.current = null;
      write(node, kept);
      return;
    }
    own.current = null;
    const end =
      axis === "x" ? node.scrollWidth - node.clientWidth : node.scrollHeight - node.clientHeight;
    write(node, Math.max(0, Math.min(end, kept)));
    if (Math.abs(at.current - home) < 1) return;
    guided.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(rest, GUIDE_MS);
    node.scrollTo({
      [axis === "x" ? "left" : "top"]: home,
      behavior: window.matchMedia(REDUCED).matches ? "auto" : "smooth",
    });
    // Only a new first step moves the box.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first]);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    let frame = 0;

    /** On the way: the steps drawn never run out. */
    const track = () => {
      frame = 0;
      if (guided.current) return;
      const start = startOf(node);
      if (!start) return;
      const edge = start.index <= 1 || start.index >= 2 * latest.current.beyond - 1;
      if (edge || latest.current.hurry?.(start.first)) say(node, start.first);
    };

    const onScroll = () => {
      at.current = read(node);
      if (frame === 0) frame = requestAnimationFrame(track);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(rest, REST_MS);
    };
    // A hand on the box takes it over from a scroll the calendar started.
    const onHand = () => {
      guided.current = false;
    };

    node.addEventListener("scroll", onScroll, { passive: true });
    node.addEventListener("wheel", onHand, { passive: true });
    node.addEventListener("touchstart", onHand, { passive: true });
    return () => {
      node.removeEventListener("scroll", onScroll);
      node.removeEventListener("wheel", onHand);
      node.removeEventListener("touchstart", onHand);
      cancelAnimationFrame(frame);
      window.clearTimeout(timer.current);
    };
    // The box stands for as long as the span does; what changes is read from `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
