import type { ComponentProps } from "react";

import { chartFormat } from "@/internal/chart/format";
import { cn } from "@/lib/cn";

import {
  type FunnelMark,
  type FunnelStep,
  FunnelSteps,
  type FunnelWords,
  stepsColumns,
  stepsList,
} from "./funnel-steps";

export type { FunnelMark, FunnelStep, FunnelWords } from "./funnel-steps";

export type FunnelProps = Omit<ComponentProps<"ol">, "children"> & {
  /** The steps in their order, the widest first. */
  data: readonly FunnelStep[];
  /** How the counts are written, as `Intl.NumberFormat` options. */
  format?: Intl.NumberFormatOptions;
  /**
   * The locale the counts are written with. Left out, it is the one of the nearest
   * `LocaleProvider` (`de-DE` without one).
   */
  locale?: string;
  /**
   * What each step's rate is measured against: the step before (`previous`, the default: where
   * the flow loses people) or the first step (`first`: how many of all get this far). After a
   * step without a rate (`rate: false` or `null`), `first` is that step.
   */
  rate?: "previous" | "first";
  /** The words a screen reader hears after a rate. */
  rateLabels?: { previous: string; first: string };
  /** `neutral` measures in the text colour; `accent` is Indigo, for the one flow a view is about. */
  tone?: "neutral" | "accent";
  /** Whether the bars grow out of their baseline one after the other where it first shows. */
  drawIn?: boolean;
  /**
   * The one step to look at, the one that now loses more than it used to: its rate takes the
   * tone, and its words (and a note) stand under its bar with an icon.
   */
  mark?: FunnelMark;
  /** Its own words in place of the locale's. */
  words?: FunnelWords;
};

/**
 * A flow and what it loses on the way: quotes written, sent, opened, accepted. A row per step,
 * its count and the share that came on from the step before; its bar is as long as its share
 * of the first step, and the faint bar behind it is the step before, so what was lost between
 * two steps is the gap between the two. One hue: the steps are one flow.
 *
 * A step that people also reach from elsewhere (`rate: false`), or whose rate nobody knows
 * (`rate: null`), has a dash and no bar, and the bars start afresh after it; its `remark` says
 * why. A rate counted over fewer days than the counts is handed in (`rate: 0.31`), and the bar
 * follows it.
 *
 * A step's name links where it has `href`; `detail` and `change` stand quietly beside its count,
 * and fold under its name where the funnel is narrower than 32rem (it then takes the width of
 * its place, as a container). With a `rateChange` every change stands after its own figure, and
 * under it where the funnel is narrower than 42rem. A `remark` stands under the bar. Two doors
 * that join one flow are a `FunnelDoors`.
 *
 * Name it with an `aria-label`; it is an ordered list, read step by step. Plain markup and
 * server-safe: bars are fills pushed by `translate` and grow in by CSS.
 */
export function Funnel({
  data,
  format,
  locale,
  rate = "previous",
  rateLabels,
  tone = "neutral",
  drawIn = true,
  mark,
  words,
  className,
  ...props
}: FunnelProps) {
  const columns = stepsColumns([data], rate);
  return (
    <ol data-slot="funnel" className={cn(stepsList(columns), className)} {...props}>
      <FunnelSteps
        steps={data}
        locale={locale}
        numbers={locale === undefined ? null : chartFormat(locale, format)}
        format={format}
        rate={rate}
        rateLabels={rateLabels}
        tone={tone}
        drawIn={drawIn}
        queue={0}
        mark={mark}
        words={words}
        columns={columns}
      />
    </ol>
  );
}
