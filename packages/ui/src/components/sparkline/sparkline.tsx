import type { ComponentProps, ReactNode } from "react";

import { forcedBox, forcedFill, forcedStroke, type MarkInk } from "@/internal/chart/forced-colors";
import { lastIncomplete } from "@/internal/chart/incomplete";
import { lane, laneAt } from "@/internal/chart/lane";
import { areaPath, type Curve, linePath, type MaybePoint, SIZE } from "@/internal/chart/path";
import { extent, known, share } from "@/internal/chart/scale";
import { type SeriesColor, seriesPaint } from "@/internal/chart/series-color";
import {
  type Stretch,
  type UsualBetter,
  type UsualColors,
  usualPoints,
  usualShape,
} from "@/internal/chart/usual";
import { dotted } from "@/internal/chart/usual-marks";
import { cn } from "@/lib/cn";

import { SparklineUsual } from "./sparkline-usual";

/**
 * Days that stand out: the first and the last of them, as places in `data`, both included.
 * `direction` is the side of the usual they are on; left out, whether they were more or less than
 * usual all together, as the figure beside the curve says it.
 */
export type SparklineStretch = Stretch;

export type SparklineProps = Omit<ComponentProps<"span">, "children" | "color"> & {
  /** The values, oldest first. `null` is a gap. */
  data: readonly (number | null)[];
  /** `area` washes the room under the line, fading to its foot. */
  variant?: "line" | "area";
  /**
   * `neutral` is the text colour, `accent` Indigo for the one figure a view is about, `muted`
   * the quiet grey for a trend that is only context.
   */
  tone?: "neutral" | "accent" | "muted";
  /**
   * The series colour of what the line is about, where that has one of its own: the trend of a
   * service in the colour its bars and parts wear. It wins over `tone`.
   */
  color?: SeriesColor;
  curve?: Curve;
  /** Its height in px; it takes the width of its place. */
  height?: number;
  /**
   * Whether the line starts from zero. Off by default: a sparkline shows a shape, not a size. On
   * where a `usual` was handed in that nobody knows.
   */
  zero?: boolean;
  /** Mark the latest value with a dot. On by default, and off with a `usual`. */
  end?: boolean;
  /**
   * What is usual on each day, or one number for all of them, to show what shape a rise or a fall
   * had. The usual is then a straight grey line and only what stands out leaves it: a rise stands
   * on the line, a fall hangs from it. `null` is a day whose usual nobody knows, which is a gap;
   * where none is known, the line is drawn as it is without a `usual`, from zero.
   *
   * What it draws is grey or in the two tones of `colors`, so `tone`, `color`, `variant` and `zero`
   * have no say in it.
   *
   * Each day is held against its own, as a share of it: twice as much fills the height, and so
   * does nothing at all. `reach` says otherwise.
   */
  usual?: number | null | readonly (number | null)[];
  /**
   * The days that are more or less than chance explains, one run of them or several. The caller
   * says which, the curve judges nothing: what is in no stretch lies on the usual, but for the
   * days that lead into a stretch or out of it, which are drawn in grey.
   */
  stretch?: SparklineStretch | readonly SparklineStretch[];
  /** Which side of the usual is good news: `less` for a load time, `neither` where none is. */
  better?: UsualBetter;
  /**
   * The colours of a stretch. `status`, the default: green for good news, red for bad. `accent`:
   * Indigo in place of the green, for a page that keeps to one hue.
   */
  colors?: UsualColors;
  /**
   * How far from its usual a day has to be to fill the height, in the unit of `data` and above
   * nought. By default that is as much as the usual itself. Give it where a figure never doubles (a
   * blood pressure, a room's temperature), or give every curve of a list the same to compare their
   * heights.
   *
   * `{ share: 1 }` holds a rise against the busiest usual day of the stretches and not each day
   * against its own: as much again as that day fills the height, and nothing at all still does. Give
   * it where only a handful come a day: one day usually has one and the next three, and an even rise
   * would be drawn as peaks and dips. The curve does so by itself where a day of a stretch is usually
   * nought, of which there is no share.
   *
   * A day further off is not cut: it fills the height and its curve is drawn smaller. So is a curve
   * that goes both ways, whose rise and fall share the height. Where every day of the stretches is
   * usually nought, or a usual is less than that, the furthest day fills the height unless an amount
   * is given.
   */
  reach?: number | { share: number };
  /**
   * Which of the last values are still being counted, drawn in dots: `true` the last one,
   * `{ last }` the last few. With a `usual` that is seen where they leave it: the level itself is
   * known, and stays a line.
   */
  incomplete?: boolean | { last: number };
  /**
   * What the line says, in words: „Umsatz der letzten 30 Tage, steigend“. Without it the
   * sparkline is decoration, hidden from assistive tech: say the trend beside it then.
   */
  label?: string;
  /** Whether it draws itself in where it first shows (the charts' default). */
  drawIn?: boolean;
};

/**
 * A trend in a line's room: how a figure got where it is. It stands after the value in a `Stat`
 * or in a table's cell, without axes or a readout; the figure beside it says the number.
 *
 * Plain markup and server-safe: the line is drawn in a stretched square as a chart's is, so it
 * takes any width without measuring.
 *
 * In forced colours it is the system's text colour, whatever colour it names: it is the one
 * line in its place, and SVG would keep a colour chosen for another ground. A `muted` one is
 * the system's grey.
 *
 * With a `usual` it answers another question: what shape did this rise or fall have? Beside it in a
 * row stand the figure and what is usual for the same days („+1.444“, „üblich 317“): each curve
 * has a height of its own, and only the figures say which was larger. The row to copy is the story
 * „What stood out“.
 *
 * Beside `base.css` its styles are in `charts.css`.
 */
export function Sparkline({
  data,
  variant = "line",
  tone = "neutral",
  color,
  curve = "smooth",
  height = 32,
  usual,
  stretch = [],
  better,
  colors,
  reach,
  incomplete = false,
  zero = usual !== undefined,
  end = usual === undefined,
  label,
  drawIn = true,
  className,
  style,
  ...props
}: SparklineProps) {
  const usualDays = typeof usual === "number" ? data.map(() => usual) : (usual ?? []);
  const against = data.some((value, day) => known(value) && known(usualDays[day]));
  /** The first value still being counted. */
  const counting = lastIncomplete(incomplete, data.length) ?? data.length;

  return (
    <span
      data-slot="sparkline"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative block w-full min-w-12", className)}
      style={{ height, ...style }}
      {...props}
    >
      {against ? (
        <SparklineUsual
          {...{ data, curve, counting, end, drawIn, height, better, colors, reach }}
          usual={usualDays}
          stretches={[stretch].flat()}
        />
      ) : (
        <PlainLine {...{ data, curve, counting, end, drawIn, variant, tone, color, zero }} />
      )}
    </span>
  );
}

const tones = {
  neutral: "var(--lf-text)",
  accent: "var(--lf-series-1)",
  muted: "var(--lf-text-muted)",
} as const;

/** The line by itself: a trend, held against nothing. */
function PlainLine({
  data,
  curve,
  counting,
  end,
  drawIn,
  variant,
  tone,
  color: named,
  zero,
}: Pick<SparklineProps, "data" | "color"> &
  Required<Pick<SparklineProps, "curve" | "end" | "drawIn" | "variant" | "tone" | "zero">> & {
    counting: number;
  }) {
  const range = extent(data);
  let [low, high] = range ?? [0, 1];
  if (zero) {
    low = Math.min(0, low);
    high = Math.max(0, high);
  }
  if (low === high) {
    low -= 1;
    high += 1;
  }
  // A little room above and below, so a 2px line on its extremes is never cut.
  const pad = (high - low) * 0.08;
  const domain: [number, number] = [low - (zero && low === 0 ? 0 : pad), high + pad];
  const points: MaybePoint[] = data.map((value, index) =>
    value === null || !Number.isFinite(value)
      ? null
      : { x: data.length > 1 ? index / (data.length - 1) : 0.5, y: 1 - share(value, domain) },
  );
  const lastIndex = points.findLastIndex((point) => point !== null);
  const last = lastIndex === -1 ? null : points[lastIndex]!;
  const base = 1 - Math.min(1, Math.max(0, share(Math.max(domain[0], 0), domain)));
  const color = named === undefined ? tones[tone] : seriesPaint(named).fill;
  const ink: MarkInk = (named ?? tone) === "muted" ? "quiet" : "text";

  const box = (children: ReactNode, mask?: string) => (
    <svg
      aria-hidden
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      preserveAspectRatio="none"
      className="absolute inset-0 size-full overflow-visible"
      style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
    >
      {children}
    </svg>
  );
  const stroke = {
    fill: "none",
    strokeWidth: 1.5,
    strokeLinejoin: "round",
    strokeLinecap: "round",
    vectorEffect: "non-scaling-stroke",
    className: forcedStroke[ink],
    style: { stroke: color },
  } as const;
  // Cut at the last value that is final, out of the same curve.
  const parted =
    counting < data.length ? usualShape(usualPoints(data, [], domain), [], curve, counting) : null;

  return (
    <>
      <span className={cn("absolute inset-0", drawIn && "chart-draw")}>
        {variant === "area" &&
          box(
            <path
              d={areaPath(points, base, curve)}
              className={forcedFill[ink]}
              style={{ fill: color }}
            />,
            // The wash fades towards the foot: a mask, so no gradient needs an id.
            "linear-gradient(to bottom, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0))",
          )}
        {box(
          parted ? (
            <>
              <path
                d={parted.quiet + parted.lone.map((one) => linePath([one])).join("")}
                {...stroke}
              />
              <path d={parted.quietOpen} {...stroke} strokeDasharray={dotted(1.5)} />
            </>
          ) : (
            <path d={linePath(points, curve)} {...stroke} />
          ),
        )}
      </span>
      {end && last && (
        <span aria-hidden className={lane} style={laneAt(last.x, 1 - last.y)}>
          <span
            className={cn(
              "absolute right-0 bottom-0 size-1.5 translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-(--surface-below)",
              forcedBox[ink],
            )}
            style={{ backgroundColor: color }}
          />
        </span>
      )}
    </>
  );
}
