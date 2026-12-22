/**
 * The heat scale: the five steps a count is sorted into and the colour of each, as `Heatmap`,
 * `HeatGrid` and `WorldMap` draw them. Exported for a figure of one's own that should read the
 * same (a plan of rooms, a grid the kit has no part for), with `HeatLegend` as its key. Pure and
 * server-safe.
 */

/** A step of the scale: 0 for nothing, 1 to 4 from the quietest quarter to the busiest. */
export type HeatStep = 0 | 1 | 2 | 3 | 4;

/** Where the steps above nothing end: the upper bound of steps 1, 2 and 3. */
export type HeatBounds = readonly [number, number, number];

/**
 * The hue the steps run to. `accent` runs from the trough to Indigo: nothing is grey and the
 * first step already a hue, so "nothing" and "a little" differ by colour, not only by a shade.
 * `neutral` runs to the text colour, for a page where Indigo is spent.
 */
export type HeatTone = "accent" | "neutral";

/** The steps in order, from nothing to the busiest quarter: what a legend counts through. */
export const heatSteps: readonly HeatStep[] = [0, 1, 2, 3, 4];

/**
 * How much of the hue each step mixes into the placeholder, in OKLab, so the steps rise evenly.
 * The placeholder is the trough on a light ground and a shade above the page on a dark one, so
 * an empty cell reads as "nothing", never as a hole. Exported for the contrast test of the text
 * on each step (`--lf-on-heat-*`, `tokens.test.ts`); not part of the library's API.
 */
export const STEP_MIX = [0, 28, 52, 76, 100] as const;

const HUES: Record<HeatTone, string> = {
  accent: "var(--lf-series-1)",
  neutral: "var(--lf-text)",
};

/**
 * The colour of `step` mixed from `hue`, a CSS colour. For the kit's own parts; a caller names a
 * tone (`heatStepColor`).
 */
export function heatMix(step: HeatStep, hue: string): string {
  return step === 0
    ? "var(--lf-placeholder)"
    : `color-mix(in oklab, ${hue} ${STEP_MIX[step]}%, var(--lf-placeholder))`;
}

/**
 * The colour of a step, as a CSS colour (a `color-mix()` of the ground's tokens) for a `style`
 * or an SVG `fill`. It resolves where it is used, so it follows the ground and the mode the
 * element stands on.
 */
export function heatStepColor(step: HeatStep, tone: HeatTone = "accent"): string {
  return heatMix(step, HUES[tone]);
}

/**
 * The colour of text written on a step (a value in its cell), as a CSS colour from the ground's
 * tokens: whichever reads at 4.5:1 on that step of that tone, on the ground the element stands
 * on (`--lf-on-heat-*`). On nothing it is the text colour.
 */
export function heatStepTextColor(step: HeatStep, tone: HeatTone = "accent"): string {
  if (step === 0) return "var(--lf-text)";
  return tone === "accent" ? `var(--lf-on-heat-${step})` : `var(--lf-on-heat-neutral-${step})`;
}

/**
 * Where the steps of a count lie: the quartiles of the values above zero. Zero is a step of its
 * own (nothing happened), so the first step always means "something". Quartiles rather than
 * equal parts of the largest value, so one busy day does not leave every other day in the
 * lowest step. Values that are no number (`null`, `NaN`) are left out.
 */
export function heatStepBounds(values: Iterable<number | null | undefined>): HeatBounds {
  const above = [...values]
    .filter((value): value is number => value != null && Number.isFinite(value) && value > 0)
    .sort((a, b) => a - b);
  if (above.length === 0) return [0, 0, 0];
  const at = (share: number) =>
    above[Math.min(above.length - 1, Math.floor(share * above.length))] ?? 0;
  return [at(0.25), at(0.5), at(0.75)];
}

/** The step of a value against `bounds` (`heatStepBounds`): 0 for nothing, else 1 to 4. */
export function heatStepOf(value: number | null | undefined, bounds: HeatBounds): HeatStep {
  if (value == null || !Number.isFinite(value) || value <= 0) return 0;
  if (value <= bounds[0]) return 1;
  if (value <= bounds[1]) return 2;
  if (value <= bounds[2]) return 3;
  return 4;
}
