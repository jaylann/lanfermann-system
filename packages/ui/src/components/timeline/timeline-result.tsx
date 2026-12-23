"use client";

import type { ComponentProps, ReactNode } from "react";

import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { Sparkline, type SparklineProps } from "@/components/sparkline/sparkline";
import { forcedStroke } from "@/internal/chart/forced-colors";
import { known } from "@/internal/chart/scale";
import { signedFormat } from "@/internal/chart/steps";
import { type UsualBetter, type UsualColors, usualPaint } from "@/internal/chart/usual";
import { dotted, usualInk } from "@/internal/chart/usual-marks";
import { drawn } from "@/internal/drawn";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { HEIGHT, placesOn, STROKE } from "./result-curve";

export type TimelineResultProps = Omit<ComponentProps<"span">, "children"> & {
  /**
   * How much more or less than usual it was, written with its sign and in its colour: „+4.343 €“,
   * „−469 €“. Null where nobody can say: the `note` then says why, and no figure stands there.
   */
  value?: number | null;
  /** How the figure is written: `{ style: "currency", currency: "EUR" }`. Its sign comes with it. */
  format?: Intl.NumberFormatOptions;
  /**
   * What the figure is held against, under it: over how many days, and what those bring usually („in
   * 9 Tagen, üblich 1.539 €“, „Tag 5 von 14, üblich bisher 855 €“). An amount in it that can be hidden
   * is a `Masked`.
   */
  note?: ReactNode;
  /**
   * The days around it, oldest first, for its curve: a week before and two after, say. `null` is a
   * day nobody counted. Every curve of a list shows as many days, so that a narrow one was a short
   * one. Left out, the figure stands alone.
   */
  data?: readonly (number | null)[];
  /** What is usual on each of these days, or one number for all of them. */
  usual?: SparklineProps["usual"];
  /** The days beyond chance, as places in `data`. The caller says which, the curve judges nothing. */
  stretch?: SparklineProps["stretch"];
  /**
   * The day it happened, as a place in `data`: a ring stands on the curve there. What comes before it
   * was not its doing. Leave it out where nobody knows what it was.
   */
  at?: number;
  /**
   * Whether the figure is still growing: `true`, or which of the last days in `data` are still being
   * counted (`{ last: 2 }`). They are drawn in dots, and so is the entry's piece of the rail.
   */
  incomplete?: SparklineProps["incomplete"];
  /**
   * How many of the days a curve shows are still to come. They keep their room, and the usual runs on
   * over it in dots, so the curve has the scale of those above and below it.
   */
  ahead?: number;
  /** How far from its usual a day has to be to fill the height, as in a `Sparkline`. */
  reach?: number;
  /** Which side of the usual is good news: `less` for a load time, `neither` where none is. */
  better?: UsualBetter;
  /** `status`, the default: green for good news, red for bad. `accent`: Indigo for the green. */
  colors?: UsualColors;
  /**
   * Hides the amount behind glyphs; its curve stays, which says nothing of its size. Left out, it
   * follows the nearest `MaskProvider`.
   */
  masked?: boolean;
  /** The language of the figure. By default that of the nearest `LocaleProvider`. */
  locale?: Intl.LocalesArgument;
};

/**
 * What came of an entry of a `Timeline`, where there is something to show for it: the shape it had,
 * and how much it was. It goes into the entry's `result`.
 *
 * The figure stands beside its curve and right under the name, not in a column at the far end of the
 * line: which of them belongs to which is then no question. The curve is a `Sparkline` against its
 * usual, with a height of its own: only the figures say which was larger, and a page says that once
 * under its list.
 *
 * Something was measured and there is no such figure: that is a `TimelineVerdict`.
 */
export function TimelineResult({
  value,
  format,
  note,
  data,
  usual,
  stretch,
  at,
  incomplete = false,
  ahead = 0,
  reach,
  better,
  colors,
  masked: maskedProp,
  locale,
  className,
  ...props
}: TimelineResultProps) {
  const { messages, tag } = useLocale();
  const masked = useMasked(maskedProp);
  const language = locale ?? tag;
  const write = signedFormat(language, format);
  // What is written as a nought is neither good news nor bad.
  const even = known(value) && write(value) === write(0);
  return (
    <span
      data-slot="timeline-result"
      data-incomplete={incomplete ? "" : undefined}
      className={cn(
        "mt-2 flex flex-wrap items-start gap-x-4 gap-y-1 text-sm leading-5 text-fg-muted @2xl/timeline:gap-x-5",
        className,
      )}
      {...props}
    >
      {data && data.length > 0 && (
        <ResultCurve
          {...{ data, usual, stretch, at, incomplete, reach, better, colors }}
          ahead={Math.max(0, ahead)}
        />
      )}
      {/* Beside the curve, and under it only where the figure itself has no room there. */}
      <span className="flex min-w-0 grow basis-[min-content] flex-col self-center">
        {known(value) && (
          <span
            data-slot="timeline-value"
            className={cn(
              "text-lg leading-6 font-medium whitespace-nowrap",
              !even && usualPaint(value < 0 ? "less" : "more", better, colors).text,
            )}
          >
            {masked ? (
              <>
                <span className="sr-only">{messages.masked.hidden}</span>
                <MaskedValue unit={maskUnit(language, format)} />
              </>
            ) : (
              write(value)
            )}
          </span>
        )}
        {drawn(note) && (
          <span data-slot="timeline-note" className="text-pretty">
            {note}
          </span>
        )}
      </span>
    </span>
  );
}

/** Its curve, with the ring on the day itself and the days that are still to come. */
function ResultCurve({
  data,
  at,
  ahead,
  better,
  colors,
  ...rest
}: Pick<TimelineResultProps, "usual" | "stretch" | "at" | "reach" | "better" | "colors"> & {
  data: readonly (number | null)[];
  incomplete: NonNullable<TimelineResultProps["incomplete"]>;
  ahead: number;
}) {
  const { level, day } = placesOn({ data, ...rest }, at);
  const share = ahead > 0 ? (data.length - 1) / (data.length - 1 + ahead) : 1;
  const percent = (part: number) => `${Math.round(part * 1e4) / 100}%`;
  return (
    <span
      aria-hidden
      data-slot="timeline-curve"
      // All of it is drawn in as one, so the ring does not wait for its line.
      className="relative block w-22 shrink-0 chart-draw @2xl/timeline:w-36 @4xl/timeline:w-64"
      style={{ height: HEIGHT }}
    >
      <Sparkline
        {...{ data, better, colors, ...rest }}
        height={HEIGHT}
        // The one mark on it is the day itself.
        end={false}
        drawIn={false}
        className="min-w-0"
        style={{ width: percent(share) }}
      />
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
        {share < 1 && level !== null && (
          <line
            x1={percent(share)}
            x2="100%"
            y1={level}
            y2={level}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={dotted(STROKE)}
            className={cn(usualInk, forcedStroke.quiet)}
          />
        )}
        {day && (
          <circle
            data-slot="timeline-day-mark"
            cx={percent(day.x * share)}
            cy={day.top}
            r={2.5}
            strokeWidth={STROKE}
            className={cn(
              "fill-(--surface-below) forced-colors:fill-[Canvas]",
              level === null ? "stroke-fg" : usualInk,
              forcedStroke.text,
            )}
            style={
              day.direction ? { stroke: usualPaint(day.direction, better, colors).ink } : undefined
            }
          />
        )}
      </svg>
    </span>
  );
}
