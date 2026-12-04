/**
 * The arithmetic of a scrubber over a span of time, in milliseconds. Pure and server-safe; the
 * `PlayerControls` read it, and its tests pin it.
 */

/** A length that can be played: one that is not a finite number, or below zero, is none. */
export function lengthOf(duration: number): number {
  return Number.isFinite(duration) ? Math.max(0, duration) : 0;
}

/**
 * A time within the start and `duration`. A time that is not a finite number is the start, and
 * so is any time when there is no length (`lengthOf`).
 */
export function clampTime(ms: number, duration: number): number {
  if (!Number.isFinite(ms)) return 0;
  return Math.min(Math.max(0, ms), lengthOf(duration));
}

/** Which way an arrow key moves a horizontal scrubber: 1 on, -1 back, 0 for any other key. */
export function arrowWay(key: string, rtl = false): -1 | 0 | 1 {
  switch (key) {
    case "ArrowUp":
      return 1;
    case "ArrowDown":
      return -1;
    case "ArrowRight":
      return rtl ? -1 : 1;
    case "ArrowLeft":
      return rtl ? 1 : -1;
    default:
      return 0;
  }
}

/**
 * Where an arrow key takes the scrubber from `time`: `by` milliseconds on or back, kept within
 * the span. `null` for a key that is not an arrow, which the slider handles itself.
 */
export function seekByArrow(
  key: string,
  time: number,
  duration: number,
  by: number,
  rtl = false,
): number | null {
  const way = arrowWay(key, rtl);
  if (way === 0) return null;
  return clampTime(clampTime(time, duration) + way * by, duration);
}
