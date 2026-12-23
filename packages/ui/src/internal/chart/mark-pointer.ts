import type { MouseEvent, PointerEvent } from "react";

import { type MarkedDays, nearestDay } from "./mark-strip-plan";

/**
 * What is under the pointer. A finger's events go on to where it went down, so while it moves the
 * page is asked.
 */
function under(event: PointerEvent | MouseEvent): Element | null {
  const found =
    event.type === "pointermove" && "pointerType" in event && event.pointerType !== "mouse"
      ? document.elementFromPoint(event.clientX, event.clientY)
      : event.target;
  return found instanceof Element ? found : null;
}

/** The days of the mark under the pointer, if it is on one. */
export function markAt(event: PointerEvent | MouseEvent): number[] | undefined {
  const mark = under(event)?.closest<HTMLElement>("[data-mark]");
  return mark?.dataset.mark?.split(" ").map(Number);
}

/** Whether two points read the same mark, or none. */
export const sameMark = (a: readonly number[] | undefined, b: readonly number[] | undefined) =>
  a?.join() === b?.join();

/**
 * The day read beside the marks of a strip, where the pointer is in its band at `at` of the plot's
 * width: the nearest one something happened on, since a notch is too thin to be pointed at.
 */
export function bandDay(
  event: PointerEvent | MouseEvent,
  strip: MarkedDays | undefined,
  xs: readonly number[],
  at: number,
): number | undefined {
  return strip && under(event)?.closest("[data-marks-band]")
    ? nearestDay(strip, xs, at)
    : undefined;
}
