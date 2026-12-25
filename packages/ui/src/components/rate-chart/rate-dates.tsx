import { memo } from "react";

import { TimeLabels } from "@/components/time-series-chart/time-labels";
import { timeTicks } from "@/internal/chart/time";
import { cn } from "@/lib/cn";

import { type DateWidth, daysUnder, NAMED } from "./rate-days";
import type { Course } from "./rate-reading";

/** Hides a day in a plot that is narrower than it needs: a query of the row's own width. */
const HIDDEN_UNDER: Record<DateWidth, string | undefined> = {
  0: undefined,
  19: "@max-[19rem]:hidden",
  22: "@max-[22rem]:hidden",
  26: "@max-[26rem]:hidden",
  30: "@max-[30rem]:hidden",
  36: "@max-[36rem]:hidden",
  40: "@max-[40rem]:hidden",
  44: "@max-[44rem]:hidden",
  48: "@max-[48rem]:hidden",
  56: "@max-[56rem]:hidden",
  64: "@max-[64rem]:hidden",
  80: "@max-[80rem]:hidden",
};

/** When: the first day of each stretch under its mark, or a time axis where there are many. */
export const RateDates = memo(function RateDates({
  course,
  first,
  marked,
  locale,
}: {
  course: Course;
  /** The stretches whose days are written before any other: something happened there, or still runs. */
  first: readonly number[];
  /** Marks stand over them, each on its own day. */
  marked: boolean;
  locale: string;
}) {
  const { stretches, start, end, clock } = course;
  if (stretches.length > NAMED)
    return (
      <TimeLabels
        ticks={timeTicks(start, end, { ...clock, labels: { locale, centred: marked } })}
        {...{ start, end, locale, clock }}
        centred={marked}
        className="mt-3"
      />
    );
  return (
    <div
      aria-hidden
      className="chart-ticks relative mt-3 h-3 text-xs leading-none text-fg-muted tabular-nums"
    >
      {daysUnder(course, first, locale).map(({ x, from, text }, index) => (
        <span
          key={index}
          className={cn("absolute top-0 left-0 whitespace-nowrap", HIDDEN_UNDER[from])}
          style={{
            translate: `clamp(0px, calc(${(x * 100).toFixed(3)}cqw - 50%), calc(100cqw - 100%)) 0`,
          }}
        >
          {text}
        </span>
      ))}
    </div>
  );
});
