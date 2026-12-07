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

const arrows = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/** The key is an arrow: on a scrubber it seeks by a step of its own, not by the slider's. */
export function isArrow(key: string): boolean {
  return arrows.has(key);
}

/**
 * Where a seek by `by` milliseconds takes the scrubber from `time`: on when `way` is above zero,
 * back when it is below, kept within the span. `way` is any number with the sign of the move,
 * such as how far the slider would have stepped, which knows the page's direction already.
 */
export function seekBy(time: number, way: number, by: number, duration: number): number {
  return clampTime(clampTime(time, duration) + Math.sign(way) * by, duration);
}

/**
 * The slider's step for a span: a thousandth of it in whole milliseconds, between 1 and 100. A
 * fixed tenth of a second would leave a recording of three seconds thirty places to stop at.
 */
export function scrubStep(duration: number): number {
  return Math.min(100, Math.max(1, Math.round(lengthOf(duration) / 1000)));
}
