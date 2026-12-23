"use client";

import { createContext, type MouseEvent, useContext } from "react";

import type { MarkLayout } from "./mark-layout";
import type { ChartMarker, MarkerPlaces } from "./markers";
import type { ReadoutRow } from "./readout";
import type { SharedTime } from "./shared-time";
import type { TimeValue } from "./time";

/** A point being read: which one, whether it still is, and how it was reached. */
export type Scrub = {
  index: number;
  shown: boolean;
  entry: number;
  touch: boolean;
  keyboard: boolean;
  /** The days of the mark the pointer is on, over the plot: all of them are read together. */
  mark?: readonly number[];
};

/** How the pointer's layers (the crosshair, its dots and the readout) come and go. */
export const pointerFade =
  "opacity-0 transition-opacity spring-leave data-shown:opacity-100 data-shown:spring-snap data-shown:starting:opacity-0";

/** The moments of all charts of a group, on one clock: each is a stop of the pointer. */
export type GroupTime = SharedTime & {
  /** Each chart's moments as they were read, by its id. */
  moments: ReadonlyMap<string, readonly TimeValue[]>;
};

/** What a chart brings to its group: its plot, its moments and the zone it names for them. */
export type GroupMember = {
  id: string;
  element: HTMLElement;
  moments: readonly TimeValue[];
  timeZone: string | undefined;
};

/** A marker with its place in the caller's list as its key, and the caller's own object. */
export type KeyedMarker = ChartMarker & { key: number; own: ChartMarker };

/** What a chart of a group says for itself in the group's table, its keys and its day at rest. */
export type GroupReading = {
  label: string;
  /** The moments it was read for: one of older ones is not asked. */
  time: GroupTime | undefined;
  /** The columns it adds to the table, one per series. */
  columns: readonly { key: string; label: string }[];
  /** A row per series at one of the group's moments, worded where the chart has no value there. */
  read: (index: number) => ReadoutRow[];
  /** Whether it has every value of its own at a moment; a period to compare with does not count. */
  has: (index: number) => boolean;
  /**
   * From when on its values are still being counted; not told where its points stand further apart
   * than the group's, since a month being counted says nothing of a finished day in it.
   */
  counting: number | undefined;
  /** It has no value at all, and no say in which day the group shows at rest. */
  empty: boolean;
  masked: boolean;
};

/** What the charts of a `TimeSeriesChartGroup` take from it. */
export type ChartGroup = {
  height: number;
  /** The group's markers: each chart draws their rules, the first one their flags. */
  places: MarkerPlaces<KeyedMarker> | undefined;
  /** Its marks over the first chart, for each width of the plots. */
  layouts: readonly MarkLayout<KeyedMarker>[];
  /** The chart that stands first on the page. */
  first: string | undefined;
  onMarkerClick: ((marker: ChartMarker, event: MouseEvent<HTMLAnchorElement>) => void) | undefined;
  /** The zone all are read in: its own, or the first one a chart names. */
  timeZone: string | undefined;
  locale: string | undefined;
  /** Undefined until the charts have named their moments: on a server, and in the first pass. */
  time: GroupTime | undefined;
  active: Scrub | null;
  /** The moment whose values stand beside the plots: the one being read, else the one at rest. */
  day: number | undefined;
  /** A chart comes, or names other moments. */
  join: (member: GroupMember) => void;
  leave: (id: string) => void;
  /** A chart gives what it says; gives back how it takes that away. */
  tell: (id: string, reading: GroupReading) => () => void;
};

export const ChartGroupContext = createContext<ChartGroup | null>(null);

/** The group a chart stands in, or null. */
export const useChartGroup = () => useContext(ChartGroupContext);
