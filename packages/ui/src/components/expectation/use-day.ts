"use client";

import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

import type { Scrub } from "@/internal/chart/group";
import { nearest } from "@/internal/chart/scale";
import { useReadoutPlace, useSaid } from "@/internal/chart/use-details";

/**
 * The day of an `Expectation` that is read: the one the pointer or a finger is nearest to, or the one
 * the arrow keys stand on, which is said as well. `stops` are the days that can be read, by number.
 */
export function useDay({
  stops,
  from,
  placeOf,
  sentenceOf,
  masked,
}: {
  stops: readonly number[];
  /** The day the arrow keys begin at. */
  from: number;
  /** Where a day stands across the plot. */
  placeOf: (n: number) => number;
  /** What is said of a day. */
  sentenceOf: (n: number) => string;
  masked: boolean;
}) {
  const [scrub, setScrub] = useState<Scrub | null>(null);
  const [said, setSaid] = useSaid(masked);
  const finger = useRef<number | null>(null);
  const { plot: box, reach: arrive, fit, above } = useReadoutPlace(true);
  // With other days the one that was read may be gone.
  const active = scrub && stops.includes(scrub.index) ? scrub : null;

  const show = (index: number | undefined, how: { touch?: boolean; keyboard?: boolean }) => {
    if (index === undefined) return;
    if (active?.shown && active.index === index && !how.keyboard) return;
    arrive();
    setScrub((old) => ({
      ...{ index, shown: true, touch: how.touch ?? false, keyboard: how.keyboard ?? false },
      // One that was gone comes back where it is wanted, not travelling from where it left.
      entry: old?.shown ? old.entry : (old?.entry ?? 0) + 1,
    }));
    if (how.keyboard) setSaid(sentenceOf(index));
  };
  const hide = () => setScrub((old) => (old?.shown ? { ...old, shown: false, touch: false } : old));
  const dayAt = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const x = width > 0 ? (event.clientX - left) / width : 0;
    return stops[nearest(stops.map(placeOf), x)];
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // One finger owns the reading until it lifts; a second one is ignored.
    if (event.pointerType === "mouse" || finger.current !== null) return;
    finger.current = event.pointerId;
    show(dayAt(event), { touch: true });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" && event.pointerId !== finger.current) return;
    show(dayAt(event), { touch: event.pointerType !== "mouse" });
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") {
      if (event.type === "pointerleave") hide();
      return;
    }
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    hide();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = active?.shown ? stops.indexOf(active.index) : -1;
    if (event.key === "Escape" && at !== -1) {
      event.preventDefault();
      hide();
      return;
    }
    const last = stops.length - 1;
    const first = Math.max(0, stops.indexOf(from));
    const keys: Record<string, number> = {
      ArrowRight: at === -1 ? first : Math.min(last, at + 1),
      ArrowLeft: at === -1 ? first : Math.max(0, at - 1),
      Home: 0,
      End: last,
    };
    const to = keys[event.key];
    if (to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    show(stops[to], { keyboard: true });
  };
  return {
    active,
    said,
    box,
    fit,
    above,
    handlers: {
      ...{ onPointerDown, onPointerMove, onKeyDown, onBlur: hide },
      ...{ onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onPointerLeave: onPointerEnd },
    },
  };
}
