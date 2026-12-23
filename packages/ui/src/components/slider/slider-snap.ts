/**
 * Where the value of a slider with marks comes to rest: on its steps, and on its marks, which need
 * not lie on a step. Pure; `useSliderMarks` keeps the value.
 */

export type Scale = {
  min: number;
  max: number;
  step: number;
  /** The marks on the scale, from the lowest. One past its end can't be reached. */
  stops: readonly number[];
};

/** One pull of the thumb: the mark it rests on, how far that holds it, and those it has left. */
export type Pull = { on: number | null; hold: number; left: ReadonlySet<number> };

export const newPull = (): Pull => ({ on: null, hold: 0, left: new Set() });

/** More digits than this are what adding floats leaves, not a value anyone meant. */
const DIGITS = 10;

/** How many decimals a number is written with. */
function digitsOf(value: number): number {
  let digits = 0;
  while (digits < DIGITS && Number(value.toFixed(digits)) !== value) digits++;
  return digits;
}

/** Whether two values are the same place on the scale: `0.1 + 0.2` stands on 0.3. */
export const same = (a: number, b: number, { min, max }: Pick<Scale, "min" | "max">): boolean =>
  Math.abs(a - b) <= 1e-9 * (max - min);

export const clamp = (value: number, { min, max }: Pick<Scale, "min" | "max">): number =>
  Math.min(max, Math.max(min, value));

/** The step `count` steps up from the lowest value. */
const stepAt = (count: number, { min, max, step }: Scale): number =>
  clamp(Number((min + count * step).toFixed(Math.max(digitsOf(step), digitsOf(min)))), {
    min,
    max,
  });

/** The step nearest to a value. */
const onStep = (value: number, scale: Scale): number =>
  stepAt(Math.round((value - scale.min) / scale.step), scale);

/**
 * Where one can come to rest nearest to a value: a step, a mark, or the end of the scale, which the
 * last step may fall short of.
 */
export const nearest = (value: number, scale: Scale): number =>
  [onStep(value, scale), scale.max, ...scale.stops].reduce((best, place) =>
    Math.abs(place - value) < Math.abs(best - value) ? place : best,
  );

/**
 * The step the native input is given: the scale's own, or one so fine that all of `values` lie on
 * it, which are those the slider can be sent to. An input rounds a value that is off its steps (the
 * end of the scale too, where the last step is a short one), and would send a form something else
 * than what the slider shows.
 */
export function inputStep({ min, max, step }: Scale, values: readonly number[]): number {
  const off = values.filter((value) => {
    const steps = (value - min) / step;
    return Math.abs(steps - Math.round(steps)) > 1e-6;
  });
  if (off.length === 0) return step;
  // No finer than what can still be added to the largest value: a float has some 15 digits.
  const large = Math.ceil(Math.log10(Math.max(1, Math.abs(min), Math.abs(max))));
  const digits = Math.max(...[min, step, ...off].map(digitsOf));
  return Number(`1e-${Math.min(digits, Math.max(0, 14 - large))}`);
}

/** How near one comes to a mark before the thumb rests on it, and how far off it is held there. */
export type Zone = { take: number; hold: number };

/**
 * Where a pull or a press on the trough comes to rest: on a mark in its `zone`, else on what is
 * nearest to the finger. A mark holds a pull only once: past it and back, the values right beside it
 * can be had as well.
 */
export function pulled(
  value: number,
  scale: Scale,
  zone: Zone,
  { on, hold, left }: Pull,
): { value: number; pull: Pull } {
  const [near] = scale.stops
    .filter((stop) => Math.abs(stop - value) <= (stop === on ? hold : zone.take) && !left.has(stop))
    .toSorted((a, b) => Math.abs(a - value) - Math.abs(b - value));
  return {
    value: near ?? nearest(value, scale),
    pull: {
      on: near ?? null,
      hold: near === on ? hold : zone.hold,
      left: on !== null && on !== near ? new Set([...left, on]) : left,
    },
  };
}

/** The next mark in a direction, or undefined where none is left. */
function ahead(from: number, way: 1 | -1, scale: Scale): number | undefined {
  const stops = scale.stops.filter((stop) => (stop - from) * way > 0 && !same(stop, from, scale));
  return way > 0 ? stops[0] : stops.at(-1);
}

/**
 * Where an arrow goes: `by` further along the steps, and no further than the next mark. From a
 * mark between two steps it goes on to the next step.
 */
export function stepped(from: number, way: 1 | -1, by: number, scale: Scale): number {
  const steps = (from - scale.min) / scale.step;
  const standing = way > 0 ? Math.floor(steps + 1e-6) : Math.ceil(steps - 1e-6);
  const to = stepAt(standing + way * Math.max(1, Math.round(by / scale.step)), scale);
  const mark = ahead(from, way, scale);
  return mark !== undefined && (to - mark) * way >= 0 ? mark : to;
}

/** Where a page key goes: to the next mark, and past the last one to the end of the scale. */
export const paged = (from: number, way: 1 | -1, scale: Scale): number =>
  ahead(from, way, scale) ?? (way > 0 ? scale.max : scale.min);
