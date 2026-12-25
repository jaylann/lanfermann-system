import type { ReadoutRow } from "@/internal/chart/readout";
import { beyondAt, type HeldPoint } from "@/internal/chart/stretches";
import { usualPaint } from "@/internal/chart/usual";
import type { Messages } from "@/locale/messages";

import { beyondOf, type BeyondStyle } from "./lane-figure";

/**
 * What a chart by itself says of the one line it holds against its usual level, after the line's own
 * value: what is usual, and by how much the value lies beyond it. In a group the column says it.
 *
 * Pure and server-safe.
 */

export type UsualContext = {
  /** What each row's value is held against. */
  points: readonly HeldPoint[];
  /** A value in the chart's format. */
  write: (value: number) => string;
  style: BeyondStyle;
  /** What assistive tech hears while the figures are hidden. */
  hidden: string;
  words: Pick<Messages["charts"], "usualLevel" | "againstUsual">;
};

/** What is usual on a row, and how far its value lies beyond that; nothing where either is unknown. */
export function usualRows(
  { points, write, style, hidden, words }: UsualContext,
  index: number,
): ReadoutRow[] {
  const point = points[index];
  if (!point || point.value === null || point.usual === null) return [];
  const { masked, written, better, colors } = style;
  const usual: ReadoutRow = {
    key: " usual",
    label: words.usualLevel(),
    mark: "line",
    color: "var(--lf-line)",
    forced: "quiet",
    value: masked ? hidden : write(point.usual),
    masked,
  };
  const off = beyondAt(point);
  if (off === 0) return [usual];
  // Of the two figures over it, as they are written.
  const { text, sign } = beyondOf(written(point.value) - written(point.usual), style);
  return [
    usual,
    {
      key: " beyond",
      label: words.againstUsual,
      mark: "swatch",
      color: usualPaint(off < 0 ? "less" : "more", better, colors).ink,
      forced: "text",
      value: masked ? hidden : text,
      masked: masked && { ...masked, before: sign + masked.before },
    },
  ];
}

/** The columns of the table for it: what is usual, and what lies beyond it where anything does. */
export function usualTable(context: UsualContext): {
  heads: { key: string; label: string }[];
  cells: string[][];
} {
  const rows = context.points.map((_, index) => usualRows(context, index));
  const heads = [" usual", " beyond"].flatMap((key) => {
    const said = rows.flat().find((row) => row.key === key);
    return said ? [{ key, label: said.label }] : [];
  });
  return {
    heads,
    cells: rows.map((row) =>
      heads.map((head) => row.find(({ key }) => key === head.key)?.value ?? "–"),
    ),
  };
}
