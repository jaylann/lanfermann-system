"use client";

import { createContext, type ReactNode, useContext } from "react";

/** The plot of a chart as its neighbour reads it: the range of its value axis, and its height in px. */
export type PlotScale = { domain: readonly [number, number]; height: number };

/**
 * What stands right beside a chart's plot, on its scale (the column of a `Shortfall`). The chart puts
 * it in its own grid, next to the plot and exactly as high, so neither has to know what lies over and
 * under it (a legend, a lane of marks, the dates), nothing is measured and nothing is said twice.
 *
 * Every new one draws the chart anew: keep it (`useMemo`), and let what `render` returns read for
 * itself what changes under the pointer.
 */
export type PlotAside = {
  /** The values it marks: the chart's axis encloses them too. */
  values: readonly number[];
  render: (plot: PlotScale) => ReactNode;
};

const PlotAsideContext = createContext<PlotAside | null>(null);

export const PlotAsideProvider = PlotAsideContext.Provider;

/** The box of the chart and what stands beside it, whose width says how much of both is drawn. */
export const plotAsideBox = "@container/aside";

/**
 * On a phone the plot takes the room its values had: the neighbour names the levels that matter, and
 * beside both the line would be a scribble. For the chart's grid, and for the values.
 */
export const valuesGiveWay = {
  grid: "@max-[26rem]/aside:-ms-3 @max-[26rem]/aside:grid-cols-[0px_minmax(0,1fr)]",
  values: "@max-[26rem]/aside:hidden",
} as const;

/** What stands beside the plot of the chart that asks, if anything does. */
export const usePlotAside = (): PlotAside | null => useContext(PlotAsideContext);
