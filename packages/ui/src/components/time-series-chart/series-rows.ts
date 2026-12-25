import type { HeldPoint } from "@/internal/chart/stretches";

/**
 * What a row of a chart's data says of one of its series. Pure and server-safe: a chart reads its
 * rows by it, and so does a group those of the charts that have not joined yet (`early-lanes.ts`).
 */

/** The fields of a row a series names. */
type Fields = { key: string; quiet?: string; usual?: string; unusual?: string };

const fieldOf = (row: unknown, key: string) => (row as Record<string, unknown> | undefined)?.[key];

/** A field's number, or null for what is none. */
export function numberIn(row: unknown, key: string): number | null {
  const raw = fieldOf(row, key);
  if (raw === null || raw === undefined || raw === "") return null;
  const number = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(number) ? number : null;
}

/** Whether a row is known without a value for this series: bridged by its line, not a gap. */
export const quietAt = (row: unknown, { key, quiet }: Fields): boolean =>
  quiet !== undefined && Boolean(fieldOf(row, quiet)) && numberIn(row, key) === null;

/** A row's value, and what it is held against; a series that is held against nothing has none. */
export const pointOf = (row: unknown, entry: Fields | undefined): HeldPoint => ({
  value: entry ? numberIn(row, entry.key) : null,
  usual: entry?.usual === undefined ? null : numberIn(row, entry.usual),
  unusual: entry?.unusual !== undefined && Boolean(fieldOf(row, entry.unusual)),
});

/** The series that are the chart's own, without a period to compare with. */
export const ownSeries = <S extends { kind?: "comparison" }>(series: readonly S[]): S[] =>
  series.filter(({ kind }) => kind !== "comparison");

/** Whose figure it is: one of the chart's own, or one of a period to compare with. */
export type FigureOf = "own" | "comparison";

/**
 * Whether a row holds a figure, a nought and one still being counted too, of the chart's own series or
 * of those to compare with. What is usual, a target and an estimate (`ahead`) are none, nor is a day
 * known to have none (`quiet`): days that are closed are known ahead.
 */
export const holdsFigure = (
  row: unknown,
  series: readonly (Fields & { kind?: "comparison" })[],
  of: FigureOf,
): boolean =>
  series.some(
    ({ key, kind }) =>
      (kind === "comparison") === (of === "comparison") && numberIn(row, key) !== null,
  );

/**
 * Where the first arrow key stands, left or right: on the last point with a figure of its own, not on
 * a day ahead of it. With none at all, on the last to compare with; with nothing, on the last there is.
 */
export function firstStop(length: number, holds: (index: number, of: FigureOf) => boolean): number {
  for (const of of ["own", "comparison"] as const)
    for (let index = length - 1; index >= 0; index--) if (holds(index, of)) return index;
  return length - 1;
}

/** The one of a chart's own series that is held against what is usual for it, in lanes. */
export const heldSeries = <S extends Fields>(
  own: readonly S[],
  reversed: boolean | undefined,
): S | undefined => (own.length === 1 && own[0]!.usual && !reversed ? own[0] : undefined);
