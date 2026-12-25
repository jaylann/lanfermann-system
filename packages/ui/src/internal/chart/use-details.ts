"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { maskUnit } from "@/components/masked/mask-unit";
import { useLocale } from "@/locale/locale";

import { type ChartDetail, type ReadoutDetail, writeDetails } from "./details";
import {
  axisFormat,
  chartFormat,
  type ChartFormatFunction,
  type ChartNumberFormat,
} from "./format";
import { type ReadoutPlot, readoutPlot, standsAbove } from "./lane";

/**
 * The caller's lines (`details`) of every row, as a chart writes them; undefined for a chart
 * without any. Kept while the chart's props stay, as it draws itself anew with every bar or point
 * the pointer reaches.
 */
export function useDetails<Row>(
  rows: readonly Row[],
  details: ((row: Row) => readonly ChartDetail[] | undefined) | undefined,
  {
    locale,
    format,
    masked,
  }: {
    locale: string;
    format?: ChartNumberFormat | ChartFormatFunction;
    masked: boolean;
  },
): readonly (readonly ReadoutDetail[])[] | undefined {
  const { hidden } = useLocale().messages.masked;
  return useMemo(() => {
    if (!details) return undefined;
    const writing = {
      value: chartFormat(locale, format).value,
      masked: masked ? { words: hidden, unit: maskUnit(locale, axisFormat(format)) } : undefined,
    };
    return rows.map((row) => writeDetails(details(row) ?? [], writing));
  }, [rows, details, locale, format, masked, hidden]);
}

/**
 * Where a readout with a caller's lines stands in its plot: `above` is that plot where it does not
 * fit beside every mark (`standsAbove`). Measured when a place is reached (`reach`), and by the
 * readout itself before it is painted and when it or the plot changes size (`fit`). Nothing of it
 * for a chart without such lines, whose readout stands beside its mark.
 */
export function useReadoutPlace(on: boolean, beside?: number) {
  const plot = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [place, setPlace] = useState<ReadoutPlot>();
  const measure = useCallback(() => {
    if (!on || !plot.current) return;
    const next = readoutPlot(plot.current);
    setPlace((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [on]);
  const fit = useCallback(
    (sheet: number) => {
      setWidth(sheet);
      measure();
    },
    [measure],
  );
  return {
    plot,
    reach: measure,
    fit: on ? fit : undefined,
    above: on && place && standsAbove(place, width, beside) ? place : undefined,
  };
}

/**
 * What the keys said last, for a chart's live region. It is gone once `masked` changes (for
 * several charts, which of them are): no figure stays in it after the chart hides them.
 */
export function useSaid(masked: boolean | string): [string, (text: string) => void] {
  const [said, setSaid] = useState({ text: "", masked });
  if (said.masked !== masked) setSaid({ text: "", masked });
  return [said.text, (text) => setSaid({ text, masked })];
}
