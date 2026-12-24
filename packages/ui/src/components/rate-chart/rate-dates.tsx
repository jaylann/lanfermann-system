import { memo } from "react";

import { TimeLabels } from "@/components/time-series-chart/time-labels";
import { timeTicks } from "@/internal/chart/time";
import { cn } from "@/lib/cn";

import { daysUnder, NAMED } from "./rate-days";
import type { Course } from "./rate-reading";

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
      {daysUnder(course, first, locale).map(({ x, level, text }, index) => (
        <span
          key={index}
          // The smallest phones are one width more than `chart-ticks` knows.
          data-level={Math.max(0, level - 1)}
          className={cn(
            "absolute top-0 left-0 whitespace-nowrap",
            level > 0 && "@max-[19rem]:hidden",
          )}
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
