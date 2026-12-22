import { labelAlong, lane, laneAt } from "@/internal/chart/lane";
import { type ChartClock, tickLabel, type TimeTick } from "@/internal/chart/time";
import { cn } from "@/lib/cn";

/** The marks of time under a plot: the coarser ones stay as the chart narrows (`chart-ticks`). */
export function TimeLabels({
  ticks,
  start,
  end,
  locale,
  clock,
  className,
}: {
  ticks: readonly TimeTick[];
  start: number;
  end: number;
  locale: string;
  clock: ChartClock;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "chart-ticks relative col-start-2 h-3 text-xs leading-none text-fg-muted",
        className,
      )}
    >
      {ticks.map((tick) => {
        const at = end > start ? (tick.time - start) / (end - start) : 0.5;
        return (
          <div key={tick.time} data-level={tick.level} className={lane} style={laneAt(at)}>
            <span
              className="absolute top-0 right-0 whitespace-nowrap tabular-nums"
              style={labelAlong(at)}
            >
              {tickLabel(tick, locale, clock.zone)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
