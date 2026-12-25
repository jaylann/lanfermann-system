"use client";

import { createContext, type MouseEvent, useContext } from "react";

import type { Frame } from "./frame";
import type { MarkLayout } from "./mark-layout";
import type { MarkStrip } from "./mark-strip-plan";
import type { ChartMarker, MarkerPlaces } from "./markers";
import type { ReadoutRow } from "./readout";
import type { SharedTime } from "./shared-time";
import type { ChartStretch } from "./stretches";
import type { TimeValue } from "./time";
import type { UsualBetter, UsualColors } from "./usual";

/** A point being read: which one, whether it still is, and how it was reached. */
export type Scrub = {
  index: number;
  shown: boolean;
  entry: number;
  touch: boolean;
  keyboard: boolean;
  /** Where the pointer is across the plot, as a share; undefined for the keyboard. */
  x?: number;
  /** The days of the mark the pointer is on, over the plot: all of them are read together. */
  mark?: readonly number[];
};

/** How the pointer's layers (the crosshair, its dots and the readout) come and go. */
export const pointerFade =
  "opacity-0 transition-opacity spring-leave data-shown:opacity-100 data-shown:spring-snap data-shown:starting:opacity-0";

/** The moments of all charts of a group, on one clock: each is a stop of the pointer. */
export type GroupTime = SharedTime &
  Frame & {
    /** Each chart's moments as they were read, by its id. */
    moments: ReadonlyMap<string, readonly TimeValue[]>;
  };

/** The same before any chart has joined, read from the group's children: what a server can know. */
export type EarlyTime = SharedTime & Frame;

/** What a chart brings to its group: its plot, its moments and the zone it names for them. */
export type GroupMember = {
  id: string;
  element: HTMLElement;
  moments: readonly TimeValue[];
  timeZone: string | undefined;
};

/** A marker with its place in the caller's list as its key, and the caller's own object. */
export type KeyedMarker = ChartMarker & {
  key: number;
  own: ChartMarker;
  /**
   * The day it happened on as it is written, for a chart whose points stand for longer and whose
   * markers don't say their day in `at`. Else a strip reads it from there, where it is another one
   * than the point's.
   */
  on?: string;
  /** Its `value` is hidden: it holds the words assistive tech hears, and glyphs are drawn. */
  masked?: boolean;
};

/** The caller's markers with their places; `hidden` stands for each `value` of a masked chart. */
export const keyMarkers = (
  markers: readonly ChartMarker[] | undefined,
  hidden?: string,
): KeyedMarker[] =>
  (markers ?? []).map((marker, key) => ({
    ...marker,
    key,
    own: marker,
    // Its tone would say which way the hidden figure goes.
    ...(hidden !== undefined &&
      marker.value !== undefined && { value: hidden, valueTone: undefined, masked: true }),
  }));

/** What a chart has beyond its usual level in a stretch: with its sign, or as glyphs. */
export type Beyond = {
  amount: number;
  text: string;
  /** What is left of it where its digits are hidden: its sign. */
  sign: string;
  /** Its colour, a class. */
  tone: string;
  masked: { before: string; after: string } | undefined;
};

/** A stretch of the group's in its place among the moments. */
export type GroupStretch = {
  /** Its place in the caller's list. */
  index: number;
  own: ChartStretch;
  /** The moments it covers, both included, and its edges across the plots. */
  from: number;
  to: number;
  start: number;
  end: number;
  /** The day it begins on, in words. */
  day: string;
};

/** What the charts of a group with `stretches` draw and say of them. */
export type GroupStretches = {
  /** From left to right. */
  placed: readonly GroupStretch[];
  /** The one being read, in every chart: under the pointer, or pressed. */
  lit: GroupStretch | null;
  /** What all the charts that are a part have beyond their usual in it, and whether one is masked. */
  beyond: { amount: number; masked: boolean } | null;
  /** The sum over the whole time of the chart that holds all the others, which their shares are of. */
  totalSum: number | null;
  /**
   * What nobody can say until the charts have joined, and which so is not said: every figure (`all`),
   * or only the one that adds up its parts (`sum`).
   */
  waits?: "all" | "sum";
};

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
  /** Whether it has a figure there, its own or one to compare with: where the first arrow key may stand. */
  holds: (index: number, of: "own" | "comparison") => boolean;
  /**
   * From when on its values are still being counted; not told where its points stand further apart
   * than the group's, since a month being counted says nothing of a finished day in it.
   */
  counting: number | undefined;
  /** It has no value at all, and no say in which day the group shows at rest. */
  empty: boolean;
  masked: boolean;
  /** It holds the sum of the others (`total`). */
  total: boolean;
  /** The sum of its one line's values, or null without one or with several lines. */
  sum: number | null;
  /**
   * What it has beyond its usual level in a stretch: null where it did as ever, and undefined where
   * nobody can say.
   */
  beyond: (stretch: Pick<GroupStretch, "index" | "from" | "to">) => Beyond | null | undefined;
  /** The first moment its usual level is known for. */
  usualFrom: number | null;
  /** Somewhere it is beyond its usual, so that the level is drawn. */
  stoodOut: boolean;
};

/** What the charts of a `TimeSeriesChartGroup` take from it. */
export type ChartGroup = {
  height: number;
  /** The group's markers: each chart draws their rules, the first one their flags. */
  places: MarkerPlaces<KeyedMarker> | undefined;
  /** Its marks over the first chart, for each width of the plots. */
  layouts: readonly MarkLayout<KeyedMarker>[];
  /** They stand in a strip instead, over the first chart; planned for `time`, or before it is known. */
  strip: MarkStrip<KeyedMarker> | undefined;
  /** The charts that stand first and last on the page. */
  first: string | undefined;
  last: string | undefined;
  onMarkerClick: ((marker: ChartMarker, event: MouseEvent<HTMLAnchorElement>) => void) | undefined;
  /** The zone all are read in: its own, or the first one a chart names. */
  timeZone: string | undefined;
  locale: string | undefined;
  /** The colours of what is beyond the usual, unless a chart names its own. */
  colors: UsualColors | undefined;
  better: UsualBetter | undefined;
  /** Undefined for a group without `stretches`, whose column says a moment also at rest. */
  stretches: GroupStretches | undefined;
  /** Undefined until the charts have named their moments: on a server, and in the first pass. */
  time: GroupTime | undefined;
  /** Until then, the moments of those charts that are seen among the group's children. */
  early: EarlyTime | undefined;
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
