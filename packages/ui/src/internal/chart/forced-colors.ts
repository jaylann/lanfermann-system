/**
 * What the marks of a chart become in forced colours (a contrast theme of Windows). There the
 * browser paints every `background-color` in the system's Canvas, so a mark that is a filled
 * box is gone unless it says what it becomes. The rule is in DESIGN.md („Charts“).
 *
 * The recipes of the charts' marks are here. A few classes stand where they belong instead: the
 * fill in a trough (`troughFill`, `internal/trough.ts`), the fill of a `Meter`, which has to
 * outweigh its tone's class, and the custom properties a chart sets for its parts (the gap in a
 * stack, `--chart-gap`; the wash under a line, `--series`); a `Sankey`'s are a block in
 * `sankey.css`. `forced-colors.test.tsx` builds every class of these recipes, and every
 * `forced-colors:` class the charts draw at rest, with Tailwind, and holds each to the
 * declarations it must make; the Sankey's block it reads from the stylesheet.
 *
 * Every class stands behind `forced-colors:`, so nothing changes where colours are not forced.
 * System colours only. Server-safe.
 */

import { cn } from "@/lib/cn";

/**
 * What a mark turns into:
 * - `text`: the one series of a chart, or a mark whose length or place says it all. It is the
 *   system's text colour.
 * - `quiet`: what is context (a period to compare with, the value before). The system's grey.
 * - `kept`: one of several that are told apart by colour (series, parts, states, heat steps).
 *   No system colour carries that many, so the mark keeps its own and takes a 1px edge of the
 *   text colour inside its box, which reads on any Canvas.
 */
export type MarkInk = "text" | "quiet" | "kept";

/** How a mark is told apart where a chart has one series (`text`) or several (`kept`). */
export function markInkOf(several: boolean): MarkInk {
  return several ? "kept" : "text";
}

/**
 * A mark that is a filled box. The fills are important: a mark's colour is an inline style,
 * which a class alone would lose to.
 */
export const forcedBox: Record<MarkInk, string> = {
  text: "forced-colors:bg-[CanvasText]!",
  quiet: "forced-colors:bg-[GrayText]!",
  kept: "forced-colors:forced-color-adjust-none forced-colors:outline forced-colors:-outline-offset-1 forced-colors:outline-[CanvasText]",
};

/** A column that keeps its colour, edged at its value's end: above zero, and below it. */
const keptColumn = {
  above:
    "forced-colors:forced-color-adjust-none forced-colors:border-t forced-colors:border-[CanvasText]",
  below:
    "forced-colors:forced-color-adjust-none forced-colors:border-b forced-colors:border-[CanvasText]",
};

/**
 * A column of a bar chart, above zero or `below` it. One that keeps its colour is edged only at
 * its value's end, the top above zero and the bottom below: several series leave a column 2px
 * wide on a phone (three of them over 24 months), and an edge on both sides would be all of it.
 * The room between columns parts them already; their other end is cut by zero. The edge is a
 * border, which can take one side, inside the column's box.
 */
export function forcedColumn(ink: MarkInk, below: boolean): string {
  if (ink !== "kept") return forcedBox[ink];
  return below ? keptColumn.below : keptColumn.above;
}

/**
 * A mark that is a line 2px high (the key of a line in a legend or a readout). An edge inside
 * it would be all of it, so one that keeps its colour has none, as the line it stands for.
 */
export const forcedKeyLine: Record<MarkInk, string> = {
  text: forcedBox.text,
  quiet: forcedBox.quiet,
  kept: "forced-colors:forced-color-adjust-none",
};

/**
 * A line drawn in SVG, which keeps the colour it was written in: one that is the only thing
 * drawn would vanish on a Canvas its colour was not chosen for. Several lines keep theirs.
 */
export const forcedStroke: Record<MarkInk, string | undefined> = {
  text: "forced-colors:stroke-[CanvasText]!",
  quiet: "forced-colors:stroke-[GrayText]!",
  kept: undefined,
};

/** An area in SVG, filled in its line's colour. */
export const forcedFill: Record<MarkInk, string | undefined> = {
  text: "forced-colors:fill-[CanvasText]!",
  quiet: "forced-colors:fill-[GrayText]!",
  kept: undefined,
};

/**
 * What lies between a line and the level it is held against, in SVG: thin in its line's colour. It
 * is mixed with the system's ground and not see-through, as one of them lies on the other.
 */
export const forcedBetween = {
  text: "forced-colors:fill-[color-mix(in_srgb,CanvasText_20%,Canvas)]!",
  quiet: "forced-colors:fill-[color-mix(in_srgb,GrayText_20%,Canvas)]!",
};

/**
 * A marker's mark over a time chart. Its chip is a fitting, so it keeps an edge there (`depth-raised`
 * draws it; a quiet one is flat and gets the grey) and its symbols are the system's text colour; the
 * one that is read has the highlight as its edge. What ties it to its days is the text colour, as a
 * fade is gone with every background.
 */
export const forcedMark = {
  chip: "forced-colors:data-quiet:outline forced-colors:data-quiet:-outline-offset-1 forced-colors:data-quiet:outline-[GrayText] forced-colors:data-lit:outline-2 forced-colors:data-lit:-outline-offset-1 forced-colors:data-lit:outline-[Highlight]",
  tie: "forced-colors:bg-[CanvasText] forced-colors:bg-none forced-colors:opacity-100 forced-colors:data-quiet:bg-[GrayText]",
  bracket:
    "forced-colors:border-[CanvasText] forced-colors:opacity-100 forced-colors:[mask-image:none]",
};

/**
 * The hairline of a moment marked on a time chart, at its full strength: in the few system colours
 * a faint one would stand behind the lines of the value axis.
 */
export const forcedHairline = {
  text: `${forcedBox.text} forced-colors:opacity-100`,
  quiet: `${forcedBox.quiet} forced-colors:opacity-100`,
};

/**
 * A span marked on a time chart, and the piece of it that keys one without a flag in a readout: its
 * wash is gone with every background, so its ends are lines of the system's grey. Dashed, as the
 * lines of the value axis are solid in the same grey, and a moment's hairline is a solid line too.
 * One that runs past the chart's range has no end there, and no line.
 */
export const forcedSpan = ({
  startsBefore = false,
  endsAfter = false,
}: { startsBefore?: boolean; endsAfter?: boolean } = {}) =>
  cn(
    "forced-colors:border-dashed forced-colors:border-[GrayText]",
    !startsBefore && "forced-colors:border-l",
    !endsAfter && "forced-colors:border-r",
  );

/**
 * The swatch of what chance allows (`bg-chance`) in a legend, as soft as the ground it stands for
 * (`forcedBetween.quiet`). The browser would paint a mixed background in the system's Canvas.
 */
export const forcedChance =
  "forced-colors:forced-color-adjust-none forced-colors:bg-[color-mix(in_srgb,GrayText_20%,Canvas)]";

/**
 * What the reader has picked, drawn among marks of the text colour: the highlight, as its accent is
 * the one colour there. A box, a line and an area in SVG.
 */
export const forcedPicked = {
  box: "forced-colors:bg-[Highlight]!",
  stroke: "forced-colors:stroke-[Highlight]!",
  fill: "forced-colors:fill-[Highlight]!",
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
 * The dot on a line where the pointer stands. Its ring of the ground is a shadow, which forced
 * colours drop, so a dot in its line's colour would be lost in the line: where that colour is
 * forced, the dot is the system's highlight, as what the pointer is on. A dot that keeps its
 * colour keeps its edge, and its ring (`forcedDotRing`).
 */
export const forcedPointerDot: Record<MarkInk, string> = {
  text: "forced-colors:bg-[Highlight]!",
  quiet: "forced-colors:bg-[Highlight]!",
  kept: forcedBox.kept,
};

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

/**
 * The row being read (`data-current`) in a chart of rows (a `Dumbbell`): its wash is a
 * background, which the system's ground replaces, so it is edged in the system's highlight.
 */
export const forcedCurrentRow =
  "forced-colors:data-current:outline forced-colors:data-current:-outline-offset-1 forced-colors:data-current:outline-[Highlight]";

/**
 * A cell of a strip of states (a `Tracker`). It keeps its status colour between two rules of
 * the system's text colour, above and below: the strip reads as a band on any Canvas, and a
 * cell without data as a gap in it. Not an edge all round, as other marks that keep their
 * colour take: a strip of ninety days leaves a cell 3px wide on a phone, and the edge would be
 * all of it. The cell being read wears the system's highlight.
 */
export const forcedStripCell =
  "forced-colors:forced-color-adjust-none forced-colors:border-y forced-colors:border-[CanvasText] forced-colors:data-current:border-[Highlight]";

/**
 * A wash under a row's name (a `BarList` of `variant="wash"`). As a fill in a trough it would
 * be the system's highlight, and the name over it in the text colour would not be read (white
 * on cyan in High Contrast Black, about 1.5:1); text in the highlight's own text colour would
 * vanish where the name runs past the wash. So the wash is only an edge in the highlight, and
 * the name stands on the system's ground. Merged after `troughFill` with `cn()`, it takes the
 * place of the trough's fill.
 */
export const forcedWash =
  "forced-colors:bg-transparent forced-colors:outline forced-colors:-outline-offset-1 forced-colors:outline-[Highlight]";

/** A square that stands for nothing (a hidden series, a day without a count): only its edge. */
export const forcedEmpty = "forced-colors:outline forced-colors:-outline-offset-1";
