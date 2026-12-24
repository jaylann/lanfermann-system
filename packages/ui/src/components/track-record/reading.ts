"use client";

import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";

import { useTouchElsewhere } from "@/internal/chart/cell-reading";
import { useSaid } from "@/internal/chart/use-details";

import type { Placed, TrackRecordKind, TrackRecordTry } from "./judge";
import { inOrder, type Row } from "./layout";

/**
 * The try that is read, and the kind it is one of: the caller's own objects. `key` is what `active`
 * takes, in this figure or in another one of the same tries.
 */
export type TrackRecordActive = { kind: TrackRecordKind; tried: TrackRecordTry; key: string };

/** A mark as the keys see it: which try, and where it stands across the plot. */
export type Stop = { key: string; at: number };

/** The try that was read last. */
export type Read = {
  key: string;
  /** Whether it still is. */
  shown: boolean;
  /** Counts the times something came to be read after nothing was. */
  entry: number;
  /** The way the reader went to it: 1 to the right, −1 to the left. */
  way: 1 | -1;
  /** `active` has named it since: what this figure tells comes back to it, as where two are linked. */
  shared?: boolean;
};

/** How near the pointer has to be to a mark for it to be read, in px. */
const REACH = 44;

/**
 * Where a key leads from the mark that is read: along its row from the lowest value to the highest,
 * and up or down to the mark of the next row that stands nearest. From nowhere every key leads to the
 * first one, `End` to the last. Null for a key that leads nowhere.
 */
export function stopAfter(
  rows: readonly (readonly Stop[])[],
  from: string | null,
  key: string,
  ctrlKey = false,
): string | null {
  const walked = rows.filter((row) => row.length > 0);
  const row = walked.findIndex((stops) => stops.some((stop) => stop.key === from));
  const stops = walked[row];
  if (!stops) {
    const first = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home"].includes(key);
    return (
      (first ? walked[0]?.[0] : key === "End" ? walked.at(-1)?.at(-1) : undefined)?.key ?? null
    );
  }
  const column = stops.findIndex((stop) => stop.key === from);
  const away = ({ at }: Stop) => Math.abs(at - stops[column]!.at);
  const nearest = (other: readonly Stop[]) =>
    other.reduce((best, stop) => (away(stop) < away(best) ? stop : best));
  switch (key) {
    case "ArrowLeft":
      return stops[Math.max(0, column - 1)]!.key;
    case "ArrowRight":
      return stops[Math.min(stops.length - 1, column + 1)]!.key;
    case "ArrowUp":
      return row === 0 ? from : nearest(walked[row - 1]!).key;
    case "ArrowDown":
      return row === walked.length - 1 ? from : nearest(walked[row + 1]!).key;
    case "Home":
      return (ctrlKey ? walked[0]! : stops)[0]!.key;
    case "End":
      return (ctrlKey ? walked.at(-1)! : stops).at(-1)!.key;
    default:
      return null;
  }
}

/** The mark nearest to the pointer in the row it is over. */
function markNear({ target, clientX, clientY }: MouseEvent | PointerEvent): string | null {
  const row = target instanceof Element ? target.closest("[data-row]") : null;
  let best: { key: string; far: number } | null = null;
  for (const mark of row?.querySelectorAll<HTMLElement>("[data-try]") ?? []) {
    const box = mark.getBoundingClientRect();
    const far = Math.hypot(box.left + box.width / 2 - clientX, box.top + box.height / 2 - clientY);
    if (far < REACH && (best === null || far < best.far)) best = { key: mark.dataset.try!, far };
  }
  return best?.key ?? null;
}

/**
 * Which try is read, by the pointer, a finger or the keys, and which one a click or Enter chose. A
 * mouse reads the nearest mark of the row it is over and lets go beside them; what a touch reads stays
 * read until the next touch elsewhere.
 */
export function useReading(
  box: RefObject<HTMLElement | null>,
  rows: readonly Row[],
  at: (value: number) => number,
  {
    masked,
    sentence,
    active,
    onActiveChange,
    onTryClick,
  }: {
    /** The amounts are hidden: what was said before they were is gone too. */
    masked: boolean;
    /** What assistive tech hears of a try the keys led to. */
    sentence: (kind: TrackRecordKind, one: Placed) => string;
    /** The try that is pointed at elsewhere on the page. */
    active: string | null;
    onActiveChange: ((active: TrackRecordActive | null) => void) | undefined;
    onTryClick: ((active: TrackRecordActive) => void) | undefined;
  },
) {
  const [read, setRead] = useState<Read | null>(null);
  const [touched, setTouched] = useState(false);
  /** What was read before a finger came down; null once a mouse did. Its first tap on a try only reads. */
  const finger = useRef<{ before: string | null }>(null);
  const [said, setSaid] = useSaid(masked);

  const tries = useMemo(
    () =>
      new Map(
        rows.flatMap((row) =>
          inOrder(row).map((one) => [one.key, { kind: row.judged.kind, one }] as const),
        ),
      ),
    [rows],
  );
  const stops = useMemo(
    () => rows.map((row) => inOrder(row).map(({ key, tried }) => ({ key, at: at(tried.value) }))),
    [rows, at],
  );

  // One whose try is gone is read no longer, also when the try comes back.
  const [lost, setLost] = useState(0);
  const current = read && tries.has(read.key) ? read : null;
  if (read && !current) {
    setRead(null);
    setSaid("");
    if (read.shown) setLost(lost + 1);
  }
  const tellLost = useEffectEvent(() => onActiveChange?.(null));
  useEffect(() => {
    if (lost > 0) tellLost();
  }, [lost]);
  const shown = current?.shown ? current.key : null;
  // Where figures share what is read and it is another one by now, this one is done, and tells nobody.
  if (current && shown !== null && active !== null) {
    if (active === shown && !current.shared) setRead({ ...current, shared: true });
    else if (active !== shown && current.shared) {
      setRead({ ...current, shown: false });
      setSaid("");
    }
  }
  const activeOf = (key: string): TrackRecordActive => {
    const { kind, one } = tries.get(key)!;
    return { kind, tried: one.tried, key };
  };

  const show = (key: string) => {
    if (key === shown) return;
    // Only what the keys lead to is said; the same try is said again when they come back to it.
    setSaid("");
    const placeOf = (one: string | null) => stops.flat().find((stop) => stop.key === one)?.at ?? 0;
    setRead({
      key,
      shown: true,
      entry: (read?.entry ?? 0) + (shown === null ? 1 : 0),
      way: placeOf(key) < placeOf(shown) ? -1 : 1,
    });
    onActiveChange?.(activeOf(key));
  };
  const hide = () => {
    // A mouse that crosses the names comes here with every move: then nothing is drawn again.
    if (shown === null && !touched) return;
    setTouched(false);
    setSaid("");
    if (shown === null) return;
    setRead((old) => old && { ...old, shown: false });
    onActiveChange?.(null);
  };
  useTouchElsewhere(box, touched, hide);

  return {
    /** The one that is or was read last, and whether it still is. */
    current,
    shown,
    said,
    handlers: {
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const near = markNear(event);
        if (near !== null) {
          show(near);
          // A finger that came down beside the marks and slid onto one, or a pen above it.
          if (event.pointerType !== "mouse") setTouched(true);
        } else if (event.pointerType === "mouse") hide();
      },
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        finger.current = event.pointerType === "mouse" ? null : { before: shown };
        if (event.pointerType === "mouse") return;
        const near = markNear(event);
        if (near === null) return hide();
        show(near);
        setTouched(true);
      },
      onPointerLeave: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") hide();
      },
      onClick: (event: MouseEvent<HTMLElement>) => {
        const near = onTryClick && markNear(event);
        if (near && (finger.current === null || finger.current.before === near))
          onTryClick(activeOf(near));
      },
      onBlur: hide,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === "Escape") {
          if (shown === null) return;
          event.preventDefault();
          hide();
          return;
        }
        if (event.key === "Enter") {
          if (shown === null || !onTryClick) return;
          event.preventDefault();
          onTryClick(activeOf(shown));
          return;
        }
        // Alt and an arrow is the browser's way back.
        if (event.altKey || event.metaKey) return;
        const to = stopAfter(stops, shown, event.key, event.ctrlKey);
        if (to === null) return;
        event.preventDefault();
        show(to);
        const { kind, one } = tries.get(to)!;
        setSaid(sentence(kind, one));
      },
    },
  };
}
