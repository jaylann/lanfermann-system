import { usualDepartures } from "@/internal/chart/departures";
import { forcedBox } from "@/internal/chart/forced-colors";
import { lane, laneAt } from "@/internal/chart/lane";
import { type Curve, SIZE } from "@/internal/chart/path";
import {
  type Direction,
  type Stretch,
  type UsualBetter,
  type UsualColors,
  usualPaint,
  usualShape,
} from "@/internal/chart/usual";
import { UsualMarks } from "@/internal/chart/usual-marks";
import { cn } from "@/lib/cn";

const stroke = 1.5;

/**
 * What a `Sparkline` draws where it is held against its usual level: one line that leaves a straight
 * level and comes back to it (`usualDepartures`).
 *
 * The heights are laid into the box in px, half a stroke from its edges. A box set in by half a
 * stroke would be put on whole pixels by the browser, and every flat line in it be blurred.
 */
export function SparklineUsual({
  data,
  usual,
  stretches,
  reach,
  counting,
  better,
  colors,
  curve,
  height,
  end,
  drawIn,
}: {
  data: readonly (number | null)[];
  usual: readonly (number | null)[];
  stretches: readonly Stretch[];
  reach?: number;
  /** The first day that is still being counted. */
  counting: number;
  better?: UsualBetter;
  colors?: UsualColors;
  curve: Curve;
  height: number;
  end: boolean;
  drawIn: boolean;
}) {
  const room = height - stroke;
  const away = usualDepartures(data, usual, stretches, { reach, room, stroke });
  const shape = usualShape(away.points, away.stretches, curve, counting);
  const last = end ? away.points.findLast(({ y }) => y !== null) : undefined;
  const over = last && shape.stretches.find(({ start, end: stop }) => within(last.x, start, stop));

  const dot = (x: number, y: number, direction: Direction | null, size: string) => (
    <span key={x} className={lane} style={laneAt(x, 1 - y)}>
      <span
        className={cn(
          "absolute right-0 bottom-0 translate-x-1/2 translate-y-1/2 rounded-full",
          size,
          direction ? forcedBox.text : cn("bg-line", forcedBox.quiet),
        )}
        style={
          direction ? { backgroundColor: usualPaint(direction, better, colors).ink } : undefined
        }
      />
    </span>
  );
  return (
    <span className={cn("absolute inset-0", drawIn && "chart-draw")}>
      <svg
        aria-hidden
        viewBox={`0 0 ${SIZE} ${height}`}
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
      >
        <g transform={`translate(0 ${stroke / 2}) scale(1 ${room / SIZE})`}>
          <UsualMarks {...{ shape, stroke, better, colors }} />
        </g>
      </svg>
      <span
        aria-hidden
        className="absolute inset-x-0"
        style={{ top: stroke / 2, bottom: stroke / 2 }}
      >
        {shape.lone.map(({ x, y, direction }) => dot(x, y, direction, "size-1"))}
        {/* Without the ring a plain line's dot has: it would bite into the area under it. */}
        {last && dot(last.x, last.y!, over?.direction ?? null, "size-1.5")}
      </span>
    </span>
  );
}

const within = (x: number, from: number, to: number) => x >= from && x <= to;
