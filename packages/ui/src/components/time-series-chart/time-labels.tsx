import { heldAlong, labelAlong, lane, laneAt } from "@/internal/chart/lane";
import { type ChartClock, tickLabel, type TimeTick } from "@/internal/chart/time";
import { cn } from "@/lib/cn";

/** The marks of time under a plot: the coarser ones stay as the chart narrows (`chart-ticks`). */
export function TimeLabels({
  ticks,
  start,
  end,
  locale,
  clock,
  centred = false,
  className,
}: {
  ticks: readonly TimeTick[];
  start: number;
  end: number;
  locale: string;
  clock: ChartClock;
  /** Each stands on its very day: under a strip of marks, which say days of their own. */
  centred?: boolean;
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
          <div
            key={tick.time}
            data-level={tick.level}
            data-skips={tick.skips?.join(" ")}
            className={lane}
            style={laneAt(at)}
          >
            <span
              className="absolute top-0 right-0 whitespace-nowrap tabular-nums"
              style={centred ? heldAlong(at) : labelAlong(at)}
            >
              {tickLabel(tick, locale, clock.zone)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
