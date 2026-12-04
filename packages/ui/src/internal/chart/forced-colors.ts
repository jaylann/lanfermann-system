/**
 * What the marks of a chart become in forced colours (a contrast theme of Windows). There the
 * browser paints every `background-color` in the system's Canvas, so a mark that is a filled
 * box is gone unless it says what it becomes. The rule is in DESIGN.md („Charts“); every chart
 * reads its classes from here, and a test holds each of them to it (`forced-colors.test.tsx`).
 *
 * Every class stands behind `forced-colors:`, so nothing changes where colours are not forced.
 * System colours only. Server-safe.
 */

/**
 * What a mark turns into:
 * - `text`: the one series of a chart, or a mark whose length or place says it all. It is the
 *   system's text colour.
 * - `quiet`: what is context (a period to compare with, the value before). The system's grey.
 * - `kept`: one of several that are told apart by colour (series, parts, states, heat steps).
 *   No system colour carries that many, so the mark keeps its own and takes a 1px edge of the
 *   text colour inside its box, which reads on any Canvas.
 */
export type ForcedInk = "text" | "quiet" | "kept";

/** How a mark is told apart where a chart has one series (`text`) or several (`kept`). */
export function forcedInkOf(several: boolean): ForcedInk {
  return several ? "kept" : "text";
}

/**
 * A mark that is a filled box. The fills are important: a mark's colour is an inline style,
 * which a class alone would lose to.
 */
export const forcedInk: Record<ForcedInk, string> = {
  text: "forced-colors:bg-[CanvasText]!",
  quiet: "forced-colors:bg-[GrayText]!",
  kept: "forced-colors:forced-color-adjust-none forced-colors:outline forced-colors:-outline-offset-1 forced-colors:outline-[CanvasText]",
};

/**
 * A mark that is a line 2px high (the key of a line in a legend or a readout). An edge inside
 * it would be all of it, so one that keeps its colour has none, as the line it stands for.
 */
export const forcedLineInk: Record<ForcedInk, string> = {
  text: forcedInk.text,
  quiet: forcedInk.quiet,
  kept: "forced-colors:forced-color-adjust-none",
};

/**
 * A line drawn in SVG, which keeps the colour it was written in: one that is the only thing
 * drawn would vanish on a Canvas its colour was not chosen for. Several lines keep theirs.
 */
export const forcedStroke: Record<ForcedInk, string | undefined> = {
  text: "forced-colors:stroke-[CanvasText]!",
  quiet: "forced-colors:stroke-[GrayText]!",
  kept: undefined,
};

/** An area in SVG, filled in its line's colour. */
export const forcedFill: Record<ForcedInk, string | undefined> = {
  text: "forced-colors:fill-[CanvasText]!",
  quiet: "forced-colors:fill-[GrayText]!",
  kept: undefined,
};

/** A line of the value axis, a target, the line that joins two marks: the system's grey. */
export const forcedRule = "forced-colors:bg-[GrayText]";

/**
 * The soft band behind what the pointer or the keyboard is on (a category, a moment). A fill
 * would cover the marks it lies behind, so it is an edge in the system's highlight.
 */
export const forcedBand =
  "forced-colors:outline forced-colors:-outline-offset-1 forced-colors:outline-[Highlight]";

/** The hairline at the moment being read (a crosshair): the system's highlight. */
export const forcedPointer = "forced-colors:bg-[Highlight]";

/**
 * The ring of the ground around a dot, which keeps it clear of a line it crosses. A dot that
 * keeps its colour keeps the ring too, so the ring is the system's ground there.
 */
export const forcedDotRing = "forced-colors:ring-[Canvas]";

/**
 * The cell being read (`data-current`), on a cell that keeps its colour: its ring stands
 * outside the cell, in the system's highlight, in place of the cell's own edge.
 */
export const forcedCurrent =
  "forced-colors:data-current:outline-offset-1 forced-colors:data-current:outline-[Highlight]";

/** A square that stands for nothing (a hidden series, a day without a count): only its edge. */
export const forcedEmpty = "forced-colors:outline forced-colors:-outline-offset-1";
