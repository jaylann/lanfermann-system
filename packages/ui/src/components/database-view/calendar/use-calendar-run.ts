"use client";

import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";

import { addDays, daysBetween, monthInSight } from "./calendar-time";

const REDUCED = "(prefers-reduced-motion: reduce)";
/**
 * The least heights of a month's row, in px: one a day has room to breathe in, a close one with
 * room for two lines, and a `narrow` box's.
 */
const MIN_ROW = { wide: 144, close: 90, narrow: 56 } as const;
/** The weeks of most months: a box shows as many before its rows get more than their least height. */
const MONTH_ROWS = 5;
/** A box never shows more rows than a month has weeks. */
const MAX_ROWS = 6;
/** A scroll has come to rest when no scroll event came for this long. */
const REST_MS = 150;
/** Two sizes of a step, in px, that are one: a width read while the box scrolls is not exact. */
const SAME_STEP = 0.02;
/**
 * How long a scroll the calendar started may go without an event before it counts as lost: a busy
 * page hears of it late, and with gaps.
 */
const GUIDE_MS = 500;

/**
 * How many rows of weeks a box of `height` px has in sight, at least one and at most six. Five,
 * the weeks of a month, wherever each still has a close row's height, and a sixth once all have a
 * roomy one's. Each row is then the box's height divided by them, so the rows fill the box
 * exactly and every row's edge is a place to rest on. It goes by the box alone and never by the
 * month shown: a month of six weeks would else change every row's height as it comes by.
 */
export function rowsThatFit(height: number, narrow: boolean): number {
  if (!(height > 0)) return 1;
  const fit = (least: number) => Math.max(1, Math.min(MAX_ROWS, Math.floor(height / least)));
  if (narrow) return fit(MIN_ROW.narrow);
  return Math.max(fit(MIN_ROW.wide), Math.min(MONTH_ROWS, fit(MIN_ROW.close)));
}

/** Whether a month's rows of `px` are close ones, whose cells keep less air. */
export function isCloseRow(px: number, narrow: boolean): boolean {
  return !narrow && px < MIN_ROW.wide;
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
  /**
   * Called before the box is placed anew (when it is first drawn and when its size changes) and
   * once a scroll has come to rest. `moving` while the reader scrolls: what would change the
   * steps in sight then waits for the rest, or the box would leave the reader's place.
   */
  measure?: (box: HTMLElement, moving: boolean) => void;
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
 * Where a box stands once its steps have another size: on the same step, and as far into it, as
 * before. `beyond` steps are drawn before the first in sight, which may be another number then.
 */
export function placeAfter(
  at: number,
  before: { step: number; beyond: number },
  after: { step: number; beyond: number },
): number {
  const steps = at / before.step - before.beyond;
  // At rest it stands on the first step to the pixel: nothing adds up over many sizes.
  const off = Math.abs(steps * before.step) < 1 ? 0 : steps;
  return (after.beyond + off) * after.step;
}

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
 * once under reduced motion; a step further than what is drawn starts from its edge. Where it
 * changes with the `layout`, the box stands on the new first step at once.
 *
 * A box that changes its size (a foot that streams in under it, a dock) keeps its place in the
 * run: the step it rested on, the one a guided scroll is bound for, or the reader's own place
 * while the reader scrolls. None of it is told as a new `first`: only a hand's scroll is.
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
  /** How the steps stood when the box was last placed; `null` where it is not drawn. */
  const placed = useRef<{ step: number; beyond: number } | null>(null);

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

  /** Asks in `ms` whether the box rests, unless a scroll event comes first and asks anew. */
  const askIn = (ms: number, lost = false) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(rest, ms, lost);
  };

  /** From here on the box is on its way to the calendar's own step, until it rests there. */
  const watch = () => {
    guided.current = true;
    askIn(GUIDE_MS, true);
  };

  /** Scrolls the box to the first step in sight. */
  const guide = (node: HTMLElement, home: number) => {
    watch();
    node.scrollTo({
      [axis === "x" ? "left" : "top"]: home,
      behavior: window.matchMedia(REDUCED).matches ? "auto" : "smooth",
    });
  };

  /** Puts the box on the first step in sight at once, and watches over it until it rests there. */
  const settle = (node: HTMLElement, home: number) => {
    watch();
    write(node, home);
  };

  /**
   * Brings the box to its place where its steps have another size than when it was last placed,
   * and says how large a step is now (`0` where the box is not drawn). Called as the box changes
   * its size, and before its place is read: a scroll may be heard first.
   */
  const fit = (node: HTMLElement): number => {
    const { size: sizeOf, beyond: ahead, measure: measured } = latest.current;
    const step = sizeOf(node);
    const before = placed.current;
    if (!(step > 0)) {
      placed.current = null;
      return 0;
    }
    if (before && Math.abs(before.step - step) < SAME_STEP && before.beyond === ahead) return step;
    const after = { step, beyond: ahead };
    placed.current = after;
    const home = ahead * step;
    const to = before ? placeAfter(at.current, before, after) : home;
    const away = Math.abs(to - home) >= 1;
    measured?.(node, away && !guided.current);
    write(node, to);
    // A place set by script ends the scroll on its way: it sets off again from there.
    if (guided.current && away) guide(node, home);
    return step;
  };

  /** The step at the box's start, and the day it starts on. */
  const startOf = (node: HTMLElement): { index: number; first: string } | null => {
    const step = fit(node);
    const now = latest.current;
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

  /** No scroll event came for a while; `lost` for so long that none is to be waited for. */
  const rest = (lost: boolean) => {
    const node = box.current;
    if (!node) return;
    const step = fit(node);
    if (guided.current) {
      // The calendar asked for this step, and no hand has moved the box: wherever the scroll
      // was left (a browser ends it where the box is laid out anew), it belongs there. On a busy
      // page it may not be left but still to come, and then it adds its way to the place set
      // here: the box is let go only once it has long been quiet where it belongs (#578).
      if (!lost) return askIn(GUIDE_MS - REST_MS, true);
      const home = latest.current.beyond * step;
      if (step > 0 && Math.abs(read(node) - home) > 1) {
        settle(node, home);
        // A box that cannot reach its place would be sent there for ever: it is let go.
        if (Math.abs(at.current - home) <= 1) return;
        window.clearTimeout(timer.current);
      }
      guided.current = false;
    } else {
      // Quiet, but between two steps: fingers hold the box there, or the browser has yet to
      // bring it to an edge. Drawing the steps anew now would set the box's place by script,
      // which ends the hold and lets the snap jump. It is asked again once it stands on an edge.
      if (step > 0 && Math.abs(read(node) - Math.round(read(node) / step) * step) > 1) {
        return askIn(REST_MS);
      }
      const start = startOf(node);
      if (start) say(node, start.first);
    }
    latest.current.measure?.(node, false);
  };

  // The box is drawn, or has another size.
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    fit(node);
    const observer = new ResizeObserver(() => {
      const step = fit(node);
      // Another height may hold more steps of the same size: then `fit` has nothing to place.
      const away = Math.abs(read(node) - latest.current.beyond * step) >= 1;
      if (step > 0) latest.current.measure?.(node, away && !guided.current);
    });
    observer.observe(node);
    return () => observer.disconnect();
    // The box stands for as long as the span does; what changes is read from `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beyond, layout]);

  // The first step in sight has changed: the days stay where they were, and where the change
  // was not this hook's own the box scrolls on to the new first step.
  const was = useRef({ first, layout });
  useLayoutEffect(() => {
    const { first: before, layout: laidOut } = was.current;
    was.current = { first, layout };
    const node = box.current;
    if (!node || before === first || before === "" || first === "") return;
    const step = fit(node);
    if (!(step > 0)) return;
    const home = beyond * step;
    // Laid out anew (a week that shows one day in a narrow box, and starts on it) is no step
    // anybody asked for: the box stands there at once.
    if (laidOut !== layout) {
      own.current = null;
      settle(node, home);
      return;
    }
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
    guide(node, home);
    // Only a new first step moves the box.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first, layout]);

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
      // Another size may be heard here first: a browser that keeps to its step moves the box.
      fit(node);
      at.current = read(node);
      if (frame === 0) frame = requestAnimationFrame(track);
      askIn(REST_MS);
    };
    // A hand on the box takes it over from a scroll the calendar started, a finger that lay on
    // it before as soon as it moves.
    const onHand = () => {
      guided.current = false;
    };
    // So does a key, which scrolls a box that has the focus, but only once the box stands where
    // it belongs: most keys scroll nothing, and would leave it on its way.
    const onKey = () => {
      if (Math.abs(read(node) - latest.current.beyond * fit(node)) <= 1) onHand();
    };

    node.addEventListener("scroll", onScroll, { passive: true });
    node.addEventListener("wheel", onHand, { passive: true });
    node.addEventListener("touchstart", onHand, { passive: true });
    node.addEventListener("touchmove", onHand, { passive: true });
    node.addEventListener("keydown", onKey);
    return () => {
      node.removeEventListener("scroll", onScroll);
      node.removeEventListener("wheel", onHand);
      node.removeEventListener("touchstart", onHand);
      node.removeEventListener("touchmove", onHand);
      node.removeEventListener("keydown", onKey);
      cancelAnimationFrame(frame);
      window.clearTimeout(timer.current);
    };
    // The box stands for as long as the span does; what changes is read from `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
