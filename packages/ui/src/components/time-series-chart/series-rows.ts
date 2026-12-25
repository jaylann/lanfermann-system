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

/**
 * Whether a row holds something measured: a figure of any of the chart's own series, or a day known
 * to have none (`quiet`). A figure still being counted is one. What is usual, a target and an
 * estimate (`ahead`) are not, nor is the period to compare with, unless it is all there is: it may
 * run on where the chart's own line has not come yet.
 */
export function isMeasured(
  row: unknown,
  series: readonly (Fields & { kind?: "comparison" })[],
): boolean {
  const own = ownSeries(series);
  return (own.length > 0 ? own : series).some(
    (entry) => numberIn(row, entry.key) !== null || quietAt(row, entry),
  );
}

/**
 * Where the first arrow key stands, left or right: on the last point that is measured, not on a day
 * ahead of it. With nothing measured at all, on the last there is.
 */
export function firstStop(length: number, measured: (index: number) => boolean): number {
  for (let index = length - 1; index >= 0; index--) if (measured(index)) return index;
  return length - 1;
}

/** The one of a chart's own series that is held against what is usual for it, in lanes. */
export const heldSeries = <S extends Fields>(
  own: readonly S[],
  reversed: boolean | undefined,
): S | undefined => (own.length === 1 && own[0]!.usual && !reversed ? own[0] : undefined);
