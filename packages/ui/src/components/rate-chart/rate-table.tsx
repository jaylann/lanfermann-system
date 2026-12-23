"use client";

import { memo, type RefObject } from "react";

import { MarkerCell } from "@/components/time-series-chart/marker-layer";
import type { KeyedMarker } from "@/internal/chart/group";
import type { OnMarkerClick } from "@/internal/chart/mark-chip";
import type { MarkerPlaces } from "@/internal/chart/markers";
import { formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import type { RateAnswerWords } from "./rate-answer";
import { periodOf } from "./rate-days";
import type { Course } from "./rate-reading";

/** The heads of the table. */
export type RateTableWords = Record<
  "period" | "share" | "counted" | "compared" | "markers",
  string
>;

/**
 * All stretches in a table for assistive tech. Kept while the pointer moves: nothing here depends
 * on it.
 */
export const RateTable = memo(function RateTable({
  ref,
  course: { stretches, clock },
  places,
  label,
  of,
  words,
  write,
  hidden,
  locale,
  onMarkerClick,
}: {
  ref: RefObject<HTMLTableElement | null>;
  course: Course;
  places: MarkerPlaces<KeyedMarker>;
  label: string;
  of: string;
  words: RateTableWords & RateAnswerWords;
  write: (share: number) => string;
  /** What stands in the place of each figure where they are masked. */
  hidden: string | undefined;
  locale: string;
  onMarkerClick: OnMarkerClick | undefined;
}) {
  const { messages } = useLocale();
  const marked = places.flags.length + places.spans.length > 0;
  const count = (value: number) => formatNumber(value, { locale });
  return (
    // Hidden by a box around it: Safari draws a table's caption outside a hidden table.
    <div className="sr-only">
      <table ref={ref}>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{words.period}</th>
            <th scope="col">{words.share}</th>
            <th scope="col">{words.compared}</th>
            <th scope="col">{words.counted}</th>
            {marked && <th scope="col">{words.markers}</th>}
          </tr>
        </thead>
        <tbody>
          {stretches.map((one) => (
            <tr key={one.index}>
              <th scope="row">
                {periodOf(one, clock, { locale, withYear: true })}
                {one.open && `, ${words.counting}`}
              </th>
              <td>{one.share === null ? "–" : (hidden ?? write(one.share))}</td>
              <td>{words[one.verdict]}</td>
              <td>
                {one.whole === null
                  ? "–"
                  : (hidden ??
                    `${count(one.part!)} ${messages.charts.of} ${count(one.whole)} ${of}`)}
              </td>
              {marked && (
                <MarkerCell markers={places.at(one.index)} onMarkerClick={onMarkerClick} />
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
