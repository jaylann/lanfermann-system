"use client";

import { type CSSProperties, memo } from "react";

import { Masked } from "@/components/masked/masked";
import { cellShape } from "@/internal/chart/cell-reading";
import { cn } from "@/lib/cn";

import type { ZoneGridColumn, ZoneGridRow, ZoneGridWords } from "./zone-grid";
import { leadsSomewhere, ZoneGridKey } from "./zone-grid-key";
import { Dash, Dot, zoneFace, zoneStyle } from "./zone-grid-marks";
import { columnName, type Standing, standingAt, type ZoneLook } from "./zones";

/** How a grid says what stands in it, in its reader's language. */
export type ZoneReading = {
  words: ZoneGridWords;
  /** Whether the figures are hidden. */
  masked: boolean;
  /** A figure in the grid's language, a text as it is. */
  written: (value: number | string) => string;
  /** What stands somewhere: its place, or its zone where there is none or it is hidden. */
  placeSaid: (standing: Standing) => string;
};

/** What all rows of a grid share in how they are laid out. */
type ZoneGridLayout = {
  /** Whether the cells write their zone, as no entry has a place. */
  inWords: boolean;
  /** Whether the rows have a `detail`. */
  detailed: boolean;
  /** Whether a wide grid has room for the steps beside the cells. */
  beside: boolean;
  /** Whether any row has something to do. */
  hasSteps: boolean;
};

type ZoneGridLineProps = ZoneGridLayout & {
  row: ZoneGridRow;
  rowIndex: number;
  columns: readonly ZoneGridColumn[];
  looks: ReadonlyMap<string, ZoneLook>;
  reading: ZoneReading;
  /** The column of the cell that is read, where it is one of this row. */
  read: number | undefined;
  /** The column of the cell Tab comes in at, where it is one of this row. */
  stop: number | undefined;
  drawIn: boolean;
};

/**
 * A row of a `ZoneGrid`: its name, its cells and its steps. Kept while another row is read, as
 * every cell and every step may hold a popover.
 */
export const ZoneGridLine = memo(function ZoneGridLine({
  row,
  rowIndex,
  columns,
  looks,
  reading,
  read,
  stop,
  inWords,
  detailed,
  beside,
  hasSteps,
  drawIn,
}: ZoneGridLineProps) {
  const { words, masked, written, placeSaid } = reading;
  // A cell on a narrow grid and one of many is a square, so its dot stands clear of two digits.
  const height = beside ? "h-8 @2xl:h-7" : "h-8";
  const nameLine = beside ? "py-1.5 @2xl:py-1" : "py-1.5";
  const whose = (column: ZoneGridColumn) => `${row.label}, ${columnName(column)}`;

  const detail =
    row.detail === undefined || row.detail === null || row.detail === "" ? (
      <span className="italic">{words.unknown}</span>
    ) : (
      <Masked masked={masked}>{written(row.detail)}</Masked>
    );

  const cellText = (standing: Standing) => {
    if (standing.kind === "absent") return null;
    if (standing.kind === "unknown") return "?";
    const { zone } = standing.look;
    if (zone.none) return <Dash />;
    if (inWords) {
      return zone.short === undefined ? (
        <span className={cellWord}>{zone.label}</span>
      ) : (
        <>
          <span className={cn(cellWord, "@max-[6rem]:hidden")}>{zone.label}</span>
          <span className={cn(cellWord, "@min-[6rem]:hidden")}>{zone.short}</span>
        </>
      );
    }
    return masked || standing.value === undefined ? null : written(standing.value);
  };
  /** What a cell says to assistive tech, which sees no shade: the zone is said after the place. */
  const cellSaid = (standing: Standing) => {
    const place = placeSaid(standing);
    if (standing.kind !== "placed") return place;
    const zone = standing.look.zone.label;
    return place === zone ? place : `${place}, ${zone}`;
  };

  const steps = columns.flatMap((column, columnIndex) => {
    const step = row.cells[column.key]?.step;
    if (!step) return [];
    const at = { "data-row": rowIndex, "data-column": columnIndex };
    const inside = (
      <>
        <span className="min-w-4.5 text-left font-medium">{column.label}</span>
        <span className="text-left font-normal text-pretty text-fg-body">{step.label}</span>
        <span className="sr-only">: {whose(column)}</span>
      </>
    );
    return leadsSomewhere(step) ? (
      <ZoneGridKey
        key={column.key}
        data-slot="zone-grid-step"
        lead={step}
        about={whose(column)}
        className="h-auto min-h-(--control-sm) max-w-full shrink gap-1.5 px-2 py-0.5 leading-5 whitespace-normal"
        {...at}
      >
        {inside}
      </ZoneGridKey>
    ) : (
      <span
        key={column.key}
        data-slot="zone-grid-step"
        className="relative flex min-h-(--control-sm) max-w-full items-center gap-1.5 pr-2 leading-5"
        {...at}
      >
        {inside}
      </span>
    );
  });

  return (
    <div
      role="row"
      className={cn(
        "touch-row isolate col-span-full grid grid-cols-subgrid items-start pt-1.5 after:border-hairline last:after:hidden",
        stuckRule,
      )}
    >
      <span
        role="rowheader"
        className={cn(stuckName, "leading-5 font-medium text-pretty wrap-anywhere", nameLine)}
      >
        {row.label}
        {detailed && (
          <span className="font-normal text-fg-muted tabular-nums @2xl:hidden">
            {/* A space, not a margin: it goes where the line breaks. */}
            <span className="[word-spacing:0.25em]"> </span>
            {detail}
          </span>
        )}
      </span>
      {detailed && (
        <span
          role="gridcell"
          className={cn(detailCell, "leading-5 text-fg-muted tabular-nums", nameLine)}
        >
          {detail}
        </span>
      )}
      {columns.map((column, columnIndex) => {
        const standing = standingAt(row, column, looks);
        const cell = standing.kind === "absent" ? undefined : standing.cell;
        const key = cell !== undefined && leadsSomewhere(cell);
        const at = {
          "data-row": rowIndex,
          "data-column": columnIndex,
          "data-current": read === columnIndex ? "" : undefined,
          // One stop for all cells: the one the keys were on last.
          "data-stop": "",
          tabIndex: stop === columnIndex ? 0 : -1,
        };
        const face = cn(
          cellShape,
          // A raised neighbour's edge would lie on the ring of the one being read.
          "relative px-1 text-sm leading-5 data-current:z-1",
          height,
          inWords ? "@container" : "min-w-8 @2xl:min-w-7",
          // Read with the keys it wears the focus ring, under the pointer the text colour.
          "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent data-current:focus-visible:outline-accent",
          standing.kind === "placed" ? zoneFace : "text-fg-muted italic",
        );
        const inside = (
          <>
            <span aria-hidden className="contents">
              {cellText(standing)}
            </span>
            <span className="sr-only">{cellSaid(standing)}</span>
            {cell?.step && <Dot className="absolute top-0.5 right-0.5" />}
          </>
        );
        const strength = standing.kind === "placed" ? zoneStyle(standing.look) : undefined;
        return (
          <span
            key={column.key}
            role="gridcell"
            data-slot="zone-grid-cell"
            data-zone={standing.kind === "placed" ? standing.look.zone.key : undefined}
            data-kind={standing.kind}
            {...(key ? undefined : at)}
            className={cn(
              key ? "relative flex min-w-0 has-data-current:z-1" : face,
              drawIn && standing.kind !== "absent" && "chart-cell-in",
            )}
            style={
              {
                ...(key ? undefined : strength),
                "--chart-cell-at": columns.length > 1 ? columnIndex / (columns.length - 1) : 0,
              } as CSSProperties
            }
          >
            {key ? (
              <ZoneGridKey
                lead={cell}
                about={whose(column)}
                {...at}
                style={strength}
                className={cn(
                  face,
                  "w-full shrink gap-0 font-normal active:bg-(--zone-fill) data-popup-open:bg-(--zone-fill)",
                  // There its edge is its zone's, so the key's own stands around it, inside the
                  // room of a cell.
                  "forced-colors:m-0.5 forced-colors:h-7",
                  beside && "@2xl:forced-colors:h-6",
                )}
              >
                {inside}
              </ZoneGridKey>
            ) : (
              inside
            )}
          </span>
        );
      })}
      {hasSteps && (
        <span
          role="gridcell"
          className={cn(
            steps.length === 0
              ? "absolute"
              : [
                  // The targets of the keys reach past their faces, but never over a cell.
                  "touch-row -z-1 flex flex-wrap gap-1.5 py-px",
                  // Under their row they stay in view while the cells scroll.
                  "@max-2xl:sticky @max-2xl:left-0 @max-2xl:col-span-full @max-2xl:max-w-[100cqw] @max-2xl:justify-self-start @max-2xl:pt-1.5",
                  beside
                    ? "@2xl:pl-4"
                    : [
                        "pb-1 @2xl:sticky @2xl:left-0 @2xl:col-span-full @2xl:max-w-[calc(100cqw-22rem)] @2xl:justify-self-start @2xl:pt-1.5",
                        detailed ? "@2xl:col-start-3" : "@2xl:col-start-2",
                      ],
                ],
          )}
        >
          {steps}
        </span>
      )}
    </div>
  );
});

/**
 * A row's name and its head: it stays at the edge while the cells scroll under it, and once they do
 * they fade before it, so none ends in a hard cut. `cells` is the box they scroll in.
 */
export const stuckName = [
  "sticky -left-1 z-10 -ml-1 bg-(--surface-below) pr-2 pl-1",
  "after:absolute after:inset-y-0 after:left-full after:hidden after:w-4 after:bg-linear-to-r after:from-(--surface-below) after:to-transparent",
  "group-data-[overflow~=start]/cells:after:block",
].join(" ");

/**
 * The rule under a row, as wide as the grid is seen: it stays with the names, so it starts and ends
 * where they do however far the cells have scrolled.
 */
export const stuckRule =
  "after:sticky after:left-0 after:col-span-full after:mt-1.5 after:w-[min(100%,100cqw)] after:border-b";

/** The detail beside the name. On a narrow grid it follows the name instead. */
export const detailCell = "px-5 text-right whitespace-nowrap @max-2xl:hidden";

/** A zone's name in a cell. The room at its sides keeps the foot of an „A“, which leaves its box. */
const cellWord = "-mx-0.5 truncate px-0.5";
