/**
 * What a `ZoneGrid` works out from its zones and rows: how strong each zone is drawn, which cells
 * stand where, and which marks its legend has to explain. Pure and server-safe.
 */

import { textWidth, textWidthAtMost } from "@/internal/text-width";

import type { ZoneGridCell, ZoneGridColumn, ZoneGridRow, ZoneGridZone } from "./zone-grid";

/** The heaviest edge of a zone in forced colours, in px: more would close a square of the legend. */
const HEAVIEST = 4;

/** How a zone is drawn. */
export type ZoneLook = {
  zone: ZoneGridZone;
  /** The fill of its cells. It resolves in the cell, on the ground that stands on. */
  fill: string;
  /** How heavy its edge is in forced colours, in px. 0 where nothing is reached. */
  edge: number;
};

/** A share of the text colour over a cell without one, by the name of its token (`chart.css`). */
const over = (share: "best" | "last") =>
  `color-mix(in oklab, var(--lf-text) var(--lf-zone-${share}), var(--lf-zone-none))`;

/**
 * The look of every zone, by its key: the first the strongest, the last one reached a clear step
 * above nothing, those between at even steps. A zone in which nothing is reached (`none`) is the
 * faint cell they all start from.
 */
export function zoneLooks(zones: readonly ZoneGridZone[]): Map<string, ZoneLook> {
  const reached = zones.filter(({ none }) => !none);
  return new Map(
    zones.map((zone): [string, ZoneLook] => {
      const place = reached.indexOf(zone);
      if (place < 0) return [zone.key, { zone, fill: "var(--lf-zone-none)", edge: 0 }];
      const strength = reached.length > 1 ? 1 - place / (reached.length - 1) : 1;
      const share = Number((strength * 100).toFixed(1));
      return [
        zone.key,
        {
          zone,
          fill: `color-mix(in oklab, ${over("best")} ${share}%, ${over("last")})`,
          edge: Math.min(HEAVIEST, reached.length - place),
        },
      ];
    }),
  );
}

/** What stands where a row and a column cross. */
export type Standing =
  /** The row has no such entry: nothing to say about it. */
  | { kind: "absent" }
  /** It has one, and nobody knows where it stands. */
  | { kind: "unknown"; cell: ZoneGridCell }
  /** It stands in a zone, with its exact place where one is given. */
  | { kind: "placed"; cell: ZoneGridCell; look: ZoneLook; value: number | string | undefined };

/** What stands in a row at a column. A zone the grid does not have is one nobody knows. */
export function standingAt(
  row: ZoneGridRow | undefined,
  column: ZoneGridColumn | undefined,
  looks: ReadonlyMap<string, ZoneLook>,
): Standing {
  const cell = column && row?.cells[column.key];
  if (!cell) return { kind: "absent" };
  const look = cell.zone === null ? undefined : looks.get(cell.zone);
  if (!look) return { kind: "unknown", cell };
  return { kind: "placed", cell, look, value: cell.value === "" ? undefined : cell.value };
}

/** What a grid holds, counted once. */
export type ZoneTally = {
  /** How many entries there are, wherever they stand. */
  all: number;
  /** How many stand in a zone that is not `none`. */
  reached: number;
  /** How many stand nobody knows where. */
  unknown: number;
  /** How many have something to do. */
  steps: number;
  /** Whether any entry gives its exact place, so the cells write figures and not words. */
  figures: boolean;
  /** The zones something stands in, in their order: a legend shows no mark that is not drawn. */
  drawn: ZoneLook[];
};

/** Counts what stands in the grid's own columns; an entry under any other key is not drawn. */
export function tallyZones(
  rows: readonly ZoneGridRow[],
  columns: readonly ZoneGridColumn[],
  looks: ReadonlyMap<string, ZoneLook>,
): ZoneTally {
  const tally = { all: 0, reached: 0, unknown: 0, steps: 0, figures: false };
  const met = new Set<string>();
  for (const row of rows) {
    for (const column of columns) {
      const standing = standingAt(row, column, looks);
      if (standing.kind === "absent") continue;
      tally.all += 1;
      if (standing.cell.step) tally.steps += 1;
      if (standing.kind === "unknown") {
        tally.unknown += 1;
        continue;
      }
      const { zone } = standing.look;
      met.add(zone.key);
      if (!zone.none) tally.reached += 1;
      if (!zone.none && standing.value !== undefined) tally.figures = true;
    }
  }
  return { ...tally, drawn: [...looks.values()].filter(({ zone }) => met.has(zone.key)) };
}

/** A column's name wherever a cell is read. */
export const columnName = (column: ZoneGridColumn | undefined) =>
  column?.name ?? column?.label ?? "";

/** What the line above says about a cell, in its three parts as they follow each other. */
export type Reading = { row: string; column: string; said: string };

/** The words that read a cell; `placeSaid` says what stands in it. */
export const readingAt = (
  row: ZoneGridRow | undefined,
  column: ZoneGridColumn | undefined,
  looks: ReadonlyMap<string, ZoneLook>,
  placeSaid: (standing: Standing) => string,
): Reading => ({
  row: `${row?.label ?? ""},\u00a0`,
  column: columnName(column),
  said: ` · ${placeSaid(standingAt(row, column, looks))}`,
});

/** How many of the longest readings size the line: letters differ in width, so one is not enough. */
const LONGEST = 8;
const digits = /\p{Nd}/gu;

/**
 * The longest there is to read in a grid, by its letters: the first few as the typeface has them,
 * and the first few by the count that also knows letters the typeface's table does not.
 */
export function longestReadings(
  rows: readonly ZoneGridRow[],
  columns: readonly ZoneGridColumn[],
  looks: ReadonlyMap<string, ZoneLook>,
  placeSaid: (standing: Standing) => string,
): Reading[] {
  const readings = rows.flatMap((row) =>
    columns.map((column) => {
      const reading = readingAt(row, column, looks, placeSaid);
      // The line's digits are all of one width.
      const text = (reading.row + reading.column + reading.said).replace(digits, "0");
      return { reading, text };
    }),
  );
  const longestBy = (width: (text: string, size: number) => number) =>
    readings
      // In thousandths of the font's size, so that a part of a px still tells two apart.
      .map(({ reading, text }) => ({ reading, width: width(text, 1000) }))
      .toSorted((a, b) => b.width - a.width)
      .slice(0, LONGEST)
      .map(({ reading }) => reading);
  return [...new Set([...longestBy(textWidth), ...longestBy(textWidthAtMost)])];
}
