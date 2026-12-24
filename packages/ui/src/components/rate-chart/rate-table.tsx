"use client";

import { memo, type RefObject } from "react";

import { MarkerCells, MarkerHeads } from "@/components/time-series-chart/marker-layer";
import type { KeyedMarker } from "@/internal/chart/group";
import type { OnMarkerClick } from "@/internal/chart/mark-chip";
import { hasPeriods, type MarkerPlaces } from "@/internal/chart/markers";
import { formatNumber } from "@/lib/format";

import type { RateAnswerWords } from "./rate-answer";
import { periodOf } from "./rate-days";
import type { Course } from "./rate-reading";

/** The heads of the table. */
export type RateTableWords = Record<
  "period" | "share" | "rate" | "counted" | "compared" | "details" | "markers",
  string
>;

/**
 * All stretches in a table for assistive tech. Kept while the pointer moves: nothing here depends
 * on it.
 */
export const RateTable = memo(function RateTable({
  ref,
  course: { stretches, clock, share },
  places,
  label,
  among,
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
  /** What stands after the first count: „von 1.240 Besuchen“. */
  among: (whole: number) => string;
  words: RateTableWords & RateAnswerWords;
  write: (share: number) => string;
  /** What stands in the place of each figure where they are masked. */
  hidden: string | undefined;
  locale: string;
  onMarkerClick: OnMarkerClick | undefined;
}) {
  const marked = places.flags.length > 0;
  const setOff = hasPeriods(places);
  const count = (value: number) => formatNumber(value, { locale });
  return (
    // Hidden by a box around it: Safari draws a table's caption outside a hidden table.
    <div className="sr-only">
      <table ref={ref}>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{words.period}</th>
            <th scope="col">{share ? words.share : words.rate}</th>
            <th scope="col">{words.compared}</th>
            <th scope="col">{words.counted}</th>
            <MarkerHeads
              details={setOff ? words.details : undefined}
              markers={marked ? words.markers : undefined}
            />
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
                {one.whole === null ? "–" : (hidden ?? `${count(one.part!)} ${among(one.whole)}`)}
              </td>
              <MarkerCells
                details={setOff}
                happened={marked}
                markers={places.at(one.index)}
                onMarkerClick={onMarkerClick}
              />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
