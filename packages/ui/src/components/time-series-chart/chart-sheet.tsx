"use client";

import { memo, type RefObject, useState } from "react";

import type { ReadoutWidest } from "@/internal/chart/details";
import { pointerFade } from "@/internal/chart/group";
import { aboveAlong, lane, laneAt, type ReadoutPlot } from "@/internal/chart/lane";
import { Readout, type ReadoutContent } from "@/internal/chart/readout";
import { cn } from "@/lib/cn";

/** What a chart's readout says, and where it stands. */
export type Saying = {
  content: ReadoutContent;
  /** The point it stands beside, as a share of the width. */
  x: number;
  /** It stands before its point, not after it. */
  before: boolean;
  /** Its day is lit: it keeps out of the light, and under the marks. */
  lit: boolean;
};

type Place = {
  /** The plot it stands above, where half of it does not hold it (`useReadoutPlace`). */
  above: ReadoutPlot | undefined;
  /** The room the marks take over the plot, in px. */
  strip: number;
  widest: ReadoutWidest | undefined;
  /** Its names are the caller's phrases: they wrap where the chart ends. */
  namesWrap?: boolean;
  plot: RefObject<HTMLDivElement | null>;
  onFit: ((width: number) => void) | undefined;
};

/**
 * On a readout whose place a sheet takes that stays (`useMarkList`): it goes once that one covers it,
 * or both would be nearly gone for a moment.
 */
export const pointerCovered = "delay-100";

/** The sheet in its place. One that goes keeps what it said and where, while it fades. */
const Words = memo(
  ({ saying, above, strip, widest, namesWrap, plot, onFit }: Place & { saying: Saying | null }) => {
    if (!saying) return null;
    const { content, x, before, lit } = saying;
    return (
      <div
        // Of its own in either place: where the first width shows that it stands above, it is there
        // at once instead of travelling from beside its point.
        key={above ? "above" : "beside"}
        className={cn(lane, "chart-follow")}
        style={laneAt(x)}
      >
        <Readout
          {...content}
          widest={widest}
          namesWrap={namesWrap}
          plot={plot}
          onFit={onFit}
          className={cn(
            "absolute right-0",
            above
              ? "top-0 chart-follow"
              : cn(
                  "transition-[translate] spring-settle motion-reduce:transition-none",
                  lit ? "top-2" : "top-0",
                  before
                    ? lit
                      ? "-translate-x-6"
                      : "-translate-x-3"
                    : lit
                      ? "translate-x-[calc(100%+1.5rem)]"
                      : "translate-x-[calc(100%+0.75rem)]",
                ),
          )}
          style={above ? aboveAlong(x, above, strip) : undefined}
        />
      </div>
    );
  },
  (_, next) => next.saying === null,
);
Words.displayName = "ChartSheetWords";

/**
 * The readout of a `TimeSeriesChart`, which comes and goes on its own: without a `readout` there is
 * one only on the days something happened, and the pointer walks from one to the next.
 */
export function ChartSheet({
  saying,
  covered = false,
  ...place
}: Place & {
  saying: Saying | null;
  /** Another sheet takes its place (`pointerCovered`). */
  covered?: boolean;
}) {
  const shown = saying !== null;
  // One that was gone comes back where it is wanted, not travelling from where it left. Compared
  // while rendering, as React asks for state that follows a prop.
  const [sheet, setSheet] = useState({ shown: false, entry: 0 });
  if (sheet.shown !== shown) setSheet({ shown, entry: shown ? sheet.entry + 1 : sheet.entry });
  return (
    <div
      key={sheet.entry}
      aria-hidden
      data-shown={shown || undefined}
      // Above the marks of time, which a readout taller than the plot reaches.
      className={cn(lane, "z-10", pointerFade, covered && pointerCovered)}
    >
      <Words saying={saying} {...place} />
    </div>
  );
}
