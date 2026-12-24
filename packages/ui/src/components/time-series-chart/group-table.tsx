import { memo, type MouseEvent, type RefObject } from "react";

import type { GroupReading, KeyedMarker } from "@/internal/chart/group";
import { type ChartMarker, hasFlag, type MarkerPlaces, periodsIn } from "@/internal/chart/markers";
import type { ReadoutRow } from "@/internal/chart/readout";

import { MarkerCell } from "./marker-layer";

/** What a chart of a group says, with the chart's id. */
export type ChartReading = GroupReading & { id: string };

/** How a series is named among several charts: by its chart, or by both where a chart has several. */
const nameOf = (chart: ChartReading, column: { label: string }) =>
  chart.columns.length > 1 ? `${chart.label}, ${column.label}` : chart.label;

/** The rows of all charts at one moment, one below the other. */
export const rowsOf = (charts: readonly ChartReading[], index: number): ReadoutRow[] =>
  charts.flatMap((chart) =>
    chart.read(index).map((row) => ({
      ...row,
      key: `${chart.id}:${row.key}`,
      label: nameOf(chart, row),
    })),
  );

/**
 * The one table behind a group's charts, for assistive tech: a row per moment, a column per series.
 * Kept while the pointer moves, which changes nothing in it.
 */
export const GroupTable = memo(function GroupTable({
  ref,
  label,
  time,
  detailsHead,
  markersHead,
  moments,
  charts,
  places,
  onMarkerClick,
}: {
  ref: RefObject<HTMLTableElement | null>;
  label: string;
  /**
   * The heads of the first and the last columns; without `detailsHead` it has no period without a flag,
   * without `markersHead` nothing that happened.
   */
  time: string;
  detailsHead: string | undefined;
  markersHead: string | undefined;
  /** Each moment written out, with its year. */
  moments: readonly string[];
  charts: readonly ChartReading[];
  places: MarkerPlaces<KeyedMarker> | undefined;
  onMarkerClick: ((marker: ChartMarker, event: MouseEvent<HTMLAnchorElement>) => void) | undefined;
}) {
  return (
    <div className="sr-only">
      <table ref={ref}>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{time}</th>
            {charts.flatMap((chart) =>
              chart.columns.map((column) => (
                <th key={`${chart.id}:${column.key}`} scope="col">
                  {nameOf(chart, column)}
                </th>
              )),
            )}
            {detailsHead && <th scope="col">{detailsHead}</th>}
            {markersHead && <th scope="col">{markersHead}</th>}
          </tr>
        </thead>
        <tbody>
          {moments.map((moment, index) => (
            <tr key={index}>
              <th scope="row">{moment}</th>
              {rowsOf(charts, index).map((row) => (
                <td key={row.key}>
                  {row.value}
                  {row.usual && ` (${row.usual})`}
                </td>
              ))}
              {detailsHead && (
                <MarkerCell
                  markers={periodsIn(places?.at(index) ?? [])}
                  onMarkerClick={onMarkerClick}
                />
              )}
              {markersHead && (
                <MarkerCell
                  markers={(places?.at(index) ?? []).filter(hasFlag)}
                  onMarkerClick={onMarkerClick}
                />
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
