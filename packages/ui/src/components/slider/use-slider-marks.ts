"use client";

import type { Slider as SliderPrimitive } from "@base-ui/react/slider";
import { createContext, type RefObject, useCallback, useRef, useState } from "react";

import { numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import type { WrittenMark } from "./slider-marks-layout";
import {
  clamp,
  inputStep,
  nearest,
  newPull,
  paged,
  pulled,
  same,
  type Scale,
  stepped,
} from "./slider-snap";

/** A place on a slider's scale that means something: where it stands now, what it would take. */
export type SliderMark = {
  /**
   * Where it stands. It need not lie on a step, the thumb still stops there. One past the end of
   * the scale stands at that end with an arrow, and pressing it goes as far as the scale does.
   */
  value: number;
  /** What stands there, in a word or two and in small letters: „heute“, „mindestens“. */
  label?: string;
  /**
   * The value in other words than the slider's `format` writes it: where the scale runs in
   * something else than what is read (multiples of today, amounts that are hidden).
   */
  text?: string;
  /** Where the value stood before anyone pulled, and the way back: a disc instead of a ring. */
  origin?: boolean;
  /**
   * What it would take: a stroke instead of a ring, and a line from the thumb to it for the way
   * that is still missing. One of the marks at most. With an `origin` beside it the line is gone
   * once the thumb is past the goal; without one nothing says which side is the good one, and the
   * line runs from either. Leave `goal` out where the value met it before anyone pulled.
   */
  goal?: boolean;
};

type Props = SliderPrimitive.Root.Props<number>;
type Change = NonNullable<Props["onValueChange"]>;
type Commit = NonNullable<Props["onValueCommitted"]>;

/** In px. A press takes a mark from further away, and keeps it while the finger that lets go trembles. */
const NEAR = { drag: { take: 6, hold: 6 }, "track-press": { take: 10, hold: 14 } };

/** A mark as it is drawn: what stands there, and where a press on it goes. */
export type DrawnMark = WrittenMark & { to: number };

export type SliderMarks = {
  /** From the left. */
  marks: readonly DrawnMark[];
  /** Those the thumb is as near to as it can come: on them, or at the end they lie past. */
  reached: readonly boolean[];
  /** Goes to a value, as if it had been pulled there. */
  go: (to: number) => void;
  /** The box as wide as the way of the thumb's middle. */
  lane: RefObject<HTMLDivElement | null>;
};

/** The marks of the slider around, for its control, which draws them, and its thumb, which says them. */
export const SliderMarksContext = createContext<SliderMarks | null>(null);

/**
 * The value of a slider with marks, and the props its root takes instead of the caller's. The
 * slider keeps the value itself here (or takes the caller's), since what Base UI reports is the
 * value under the finger and not the mark beside it.
 */
export function useSliderMarks(
  list: readonly SliderMark[],
  props: Props,
): { marks: SliderMarks; root: Props } {
  const { value: given, defaultValue, min = 0, max = 100, step = 1, largeStep = 10 } = props;
  const { format, onValueChange, onValueCommitted, onPointerDownCapture } = props;
  const { tag } = useLocale();
  // One language for the figure, the marks and what is read out.
  const locale = props.locale ?? tag;
  const [own, setOwn] = useState(defaultValue ?? min);
  const value = clamp(given ?? own, { min, max });
  const lane = useRef<HTMLDivElement>(null);
  const pull = useRef(newPull());
  /** The mark that was just pressed, until the change it makes has come through. */
  const pressed = useRef<number | null>(null);
  /** The last change the caller took. Only a change is committed, so it is what to commit. */
  const told = useRef(value);

  // Two at one end, on it and past it, stand in the order of their values.
  const marks = list
    .toSorted((a, b) => a.value - b.value)
    .map((mark): DrawnMark => ({
      to: clamp(mark.value, { min, max }),
      // On a scale without a length one that lies above it still points up.
      at: max > min ? (clamp(mark.value, { min, max }) - min) / (max - min) : +(mark.value > max),
      figure: mark.text ?? numberFormatter(locale, format).format(mark.value),
      word: mark.label ?? "",
      beyond: mark.value < min || mark.value > max,
      origin: mark.origin === true,
      goal: mark.goal === true,
    }));
  const stops = marks.filter(({ beyond }) => !beyond).map(({ to }) => to);
  const scale: Scale = { min, max, step, stops };

  /** Where a change comes to rest. */
  const rest: (...change: Parameters<Change>) => number = (raw, { reason, event }) => {
    if (pressed.current !== null) return pressed.current;
    if (reason === "drag" || reason === "track-press") {
      const travel = lane.current?.clientWidth ?? 0;
      const px = travel > 0 ? (max - min) / travel : 0;
      const zone = { take: NEAR[reason].take * px, hold: NEAR[reason].hold * px };
      const next = pulled(raw, scale, zone, pull.current);
      pull.current = next.pull;
      return next.value;
    }
    const way = raw > value ? 1 : -1;
    if (reason === "keyboard") {
      const { key, shiftKey } = event;
      if (key === "Home" || key === "End") return raw;
      if ((key === "PageUp" || key === "PageDown") && stops.length > 0)
        return paged(value, way, scale);
      return stepped(value, way, shiftKey || key.startsWith("Page") ? largeStep : step, scale);
    }
    // From a screen reader's own gesture: a step, or a tenth of the scale and less at a time.
    const by = Math.abs(raw - value);
    return by <= Math.max(step, (max - min) / 10)
      ? stepped(value, way, by, scale)
      : nearest(raw, scale);
  };

  const change: Change = (raw, details) => {
    const next = rest(raw, details);
    // Still on the same mark: nothing has changed, and nothing is to be reported.
    if (same(next, value, scale)) return details.cancel();
    // What a form library reads from the event is what the slider shows.
    Object.assign(details.event.target ?? {}, { value: next });
    onValueChange?.(next, details);
    if (details.isCanceled) return;
    told.current = next;
    setOwn(next);
  };
  const commit: Commit = (_, details) => onValueCommitted?.(told.current, details);

  // The same one for good, so that a pull does not draw every mark anew.
  const go = useCallback((to: number) => {
    const slider = lane.current?.closest('[data-slot="slider"]');
    const input = slider?.querySelector<HTMLInputElement>('input[type="range"]');
    // A caller can switch the thumb off by itself, and a finger that pulls it comes first.
    if (!input || input.disabled || slider?.hasAttribute("data-dragging")) return;
    // Through the native input, so that a press is a change like any other: Base UI reports and
    // commits it, and a field around it is touched.
    pressed.current = to;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(
      input,
      String(to),
    );
    input.dispatchEvent(new Event("input", { bubbles: true }));
    pressed.current = null;
    // The arrows go on from there.
    input.focus({ preventScroll: true, focusVisible: false });
  }, []);

  return {
    marks: {
      marks,
      reached: marks.map(({ to }) => same(to, value, scale)),
      go,
      lane,
    },
    root: {
      ...props,
      locale,
      value,
      defaultValue: undefined,
      step: inputStep(scale, [value, max, ...marks.map(({ to }) => to)]),
      onValueChange: change,
      onValueCommitted: commit,
      onPointerDownCapture: (event) => {
        // A second finger is no new pull.
        if (!event.currentTarget.hasAttribute("data-dragging")) pull.current = newPull();
        onPointerDownCapture?.(event);
      },
    },
  };
}
