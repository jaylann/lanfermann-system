"use client";

import { type CSSProperties, type ReactNode, useState } from "react";

import { MASK_LENGTH, MaskedValue } from "@/components/masked/masked-glyphs";
import { RollingFigure } from "@/components/rolling-number/rolling-number";
import { type LaneTier, laneTier, linesOf, placeWords } from "@/internal/chart/way";
import { cn } from "@/lib/cn";

import { WayMeasure, WaySwatch } from "./way-marks";
import type { WayFigure, WayItem, WayTexts } from "./way-text";

// The words of a way to a target. In a wide chart they stand beside the plot, each at the height of
// what it names; in a narrow one they are rows under it. It is one list, so nothing is said twice, and
// a container query decides which (`@container/way`, on the chart), so a server draws the final one.

/** How much room the words of today take over the plot, and how far over it they stand, in px. */
export const LANE = 28;
export const LANE_FOOT = 6;

/** The words' column in a wide chart, in px: its text begins after the swatches. */
const TEXT = 224;
const COLUMN = 24 + TEXT;
/** What stands beside the plot, each with the gap before it: the measure, and in a wide chart the words. */
export const MEASURE = 12 + 12;
const BESIDE = MEASURE + 12 + COLUMN;
/** From the answer to what stands under it, in px. */
const UNDER = 60;

const Written = ({ figure }: { figure: WayFigure }) =>
  figure.masked ? (
    <>
      <MaskedValue unit={figure.masked} />
      <span className="sr-only">{figure.text}</span>
    </>
  ) : (
    figure.text
  );

/** A figure as it takes room: a glyph is as wide as an N. */
const wideAs = ({ figure }: Pick<WayItem, "figure">) =>
  figure.masked
    ? `${figure.masked.before}${"N".repeat(MASK_LENGTH)}${figure.masked.after}`
    : figure.text;

/** From which width of the chart on the rise is named over the plot (`laneTier`), and where not. */
const laneFrom: Record<LaneTier, { over: string; among: string }> = {
  42: { over: "@min-[42rem]/way:flex", among: "@min-[42rem]/way:hidden" },
  48: { over: "@min-[48rem]/way:flex", among: "@min-[48rem]/way:hidden" },
  56: { over: "@min-[56rem]/way:flex", among: "@min-[56rem]/way:hidden" },
  64: { over: "@min-[64rem]/way:flex", among: "@min-[64rem]/way:hidden" },
  76: { over: "@min-[76rem]/way:flex", among: "@min-[76rem]/way:hidden" },
};

/**
 * Where the rise is named: over the plot from some width of the chart on, if anywhere. `beside` is what
 * a part beside the plot takes of that width, in px; with a `distance` it is the chart's own words.
 */
export const riseTier = (
  texts: WayTexts,
  x: number,
  distance: boolean,
  beside = 0,
): LaneTier | undefined =>
  texts.rise &&
  laneTier({
    text: `${texts.rise.label} ${wideAs(texts.rise)}`,
    now: `${texts.today.label} ${wideAs(texts.today)}`,
    today: x,
    beside: distance ? BESIDE : beside,
  });

/** In the room kept over the plot and over any marks on it, at the head of the chart's grid. */
const atHead = "absolute top-0";

/**
 * Over the plot: today with its figure at its line, and before it what of that will pass. Today's
 * words stand after the line where they have the room there, else before it; on a phone over it, kept
 * inside the plot. The lane is a size container as wide as the plot, so its own width decides.
 */
export function WayLane({
  texts,
  x,
  tier,
  apart,
}: {
  texts: WayTexts;
  /** Where today stands, as a share of the width. */
  x: number;
  tier: LaneTier | undefined;
  /** Something stands between it and the plot: today's line is taken up under its words. */
  apart: boolean;
}) {
  const { today, rise } = texts;
  const room = `${(1 - x) * 100}cqw`;
  return (
    <div
      data-slot="time-series-chart-lane"
      className={cn("@container pointer-events-none inset-x-0 col-start-2 col-end-3", atHead)}
      style={{ height: LANE }}
    >
      {apart && (
        <span
          className="absolute bottom-0 w-px -translate-x-1/2 bg-line"
          style={{ left: `${x * 100}%`, height: LANE_FOOT }}
        />
      )}
      <p
        className={cn(
          "absolute px-2 text-sm leading-5 whitespace-nowrap",
          "[translate:var(--lane-narrow)] @min-[42rem]/way:[translate:var(--lane-wide)]",
        )}
        style={
          {
            bottom: LANE_FOOT,
            left: `${x * 100}%`,
            "--lane-narrow": `min(-50%, calc(${room} - 100% + 8px))`,
            // All of it or nothing: a hundred thousandfold is past either end.
            "--lane-wide": `clamp(-100%, calc((${room} - 100%) * 100000), 0%)`,
          } as CSSProperties
        }
      >
        <span className="text-fg-muted">{today.label} </span>
        <span className="font-medium text-fg">
          <Written figure={today.figure} />
        </span>
      </p>
      {rise && tier && (
        <p
          className={cn(
            "absolute hidden items-center gap-2 pr-2 text-sm leading-5 whitespace-nowrap",
            laneFrom[tier].over,
          )}
          style={{ bottom: LANE_FOOT, right: `${(1 - x) * 100}%` }}
        >
          <WaySwatch mark="rise" paint={rise.paint} />
          <span>
            <span className="text-fg-muted">{rise.label} </span>
            <span className={cn("font-medium", rise.paint?.text)}>
              <Written figure={rise.figure} />
            </span>
          </span>
        </p>
      )}
    </div>
  );
}

/** The names of the marks where the figures stand elsewhere, over the plot as a legend does. */
export function WayKeys({ texts, tier }: { texts: WayTexts; tier: LaneTier | undefined }) {
  const items = [texts.ahead, texts.range, texts.next, texts.rise].filter(
    (item): item is WayItem => item !== undefined && item.label !== "",
  );
  if (items.length === 0) return null;
  return (
    <ul
      data-slot="time-series-chart-way-keys"
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm leading-5 text-fg-body"
    >
      {items.map((item) => {
        const { mark, label, figure, paint } = item;
        return (
          <li
            key={mark}
            className={cn(
              "inline-flex items-center gap-2",
              mark === "rise" && tier && laneFrom[tier].among,
            )}
          >
            <WaySwatch mark={mark} paint={paint} />
            {label}
            {/* What it makes today stands nowhere else, nor what a step adds that is too small to be
              seen; the figures of the others are the part's beside. */}
            {(mark === "rise" || item === texts.next) && (
              <span className={cn("-ml-1 font-medium", paint?.text)}>
                <Written figure={figure} />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * In a wide chart a line of its own at `--at`, from the plot's top. In a narrow one, where it stands in
 * its row, the same way back undoes it: so nothing flies in as the chart is resized past the point.
 */
const placed = cn(
  "relative top-[calc(-1*var(--at))] translate-y-(--at)",
  "@min-[42rem]/way:absolute @min-[42rem]/way:inset-x-0 @min-[42rem]/way:top-0",
  "transition-opacity @min-[42rem]/way:spring-settle motion-safe:@min-[42rem]/way:transition-[translate,opacity]",
);
const placeAt = (at: number) => ({ "--at": `${at}px` }) as CSSProperties;

/** A row under a narrow chart, a line in a wide one. */
const row =
  "flex min-h-9 items-center gap-2.5 border-t border-hairline py-2 @min-[42rem]/way:block @min-[42rem]/way:min-h-0 @min-[42rem]/way:border-0 @min-[42rem]/way:py-0 @min-[42rem]/way:pl-6";

const value = "font-medium text-fg";
/** In a row the figure stands at its end, whichever of the two comes first in a line. */
const atEnd =
  "order-last ml-auto text-right @min-[42rem]/way:order-none @min-[42rem]/way:ml-0 @min-[42rem]/way:text-left";

/** What a mark is and its figure, in the order they are said. */
function Said({
  item,
  small,
  after,
}: {
  item: WayItem;
  /** Its name stands under its figure, smaller. */
  small?: boolean;
  /** Said after its name. */
  after?: ReactNode;
}) {
  const { mark, label, figure, first, about, quiet, paint } = item;
  const name = (label !== "" || after !== undefined) && (
    <span
      className={cn(
        small && "@min-[42rem]/way:block @min-[42rem]/way:text-xs @min-[42rem]/way:leading-4",
      )}
    >
      {label}
      {after}
    </span>
  );
  const written = (
    <span className={cn(atEnd, !quiet && value, paint?.text, about && "whitespace-nowrap")}>
      {about && <span className="font-normal text-fg-muted">{about} </span>}
      <Written figure={figure} />
    </span>
  );
  return (
    <>
      <WaySwatch
        mark={mark}
        paint={paint}
        className="@min-[42rem]/way:absolute @min-[42rem]/way:top-1.5 @min-[42rem]/way:left-0"
      />
      {first === "label" ? name : written} {first === "label" ? written : name}
    </>
  );
}

function Item({
  at,
  className,
  ...said
}: Parameters<typeof Said>[0] & { at: number; className?: string }) {
  return (
    <li data-mark={said.item.mark} className={cn(placed, row, className)} style={placeAt(at)}>
      <Said {...said} />
    </li>
  );
}

type Step = { next: WayItem; left: WayTexts["left"] };

/**
 * What the picked step adds and what it leaves. It comes and goes as one is picked: in a wide chart it
 * fades in at its place, in a narrow one its rows open under the others, which stay where they are.
 */
function StepItem({ step, at, masked }: { step: Step | undefined; at: number; masked: boolean }) {
  // The one that goes keeps its words while it does. Compared while rendering, as React asks for
  // state that follows a prop.
  const [kept, setKept] = useState(step);
  if (step && JSON.stringify(step) !== JSON.stringify(kept)) setKept(step);
  // Figures that are hidden while the words that hold them leave are not kept.
  const leaving = (kept?.next.figure.masked !== undefined) === masked ? kept : undefined;
  const { next, left } = step ?? leaving ?? {};
  if (!next) return null;
  return (
    <li
      data-mark={next.mark}
      data-gone={step ? undefined : ""}
      aria-hidden={step ? undefined : true}
      className={cn(
        placed,
        "grid grid-rows-[1fr] spring-settle data-gone:opacity-0 data-gone:spring-leave starting:opacity-0",
        "@max-[42rem]/way:data-gone:grid-rows-[0fr] @max-[42rem]/way:starting:grid-rows-[0fr]",
        "motion-safe:@max-[42rem]/way:transition-[grid-template-rows,opacity]",
      )}
      style={placeAt(at)}
    >
      <div className="min-h-0 overflow-hidden @min-[42rem]/way:overflow-visible">
        <div className={cn(row, "relative")}>
          <Said item={next} />
        </div>
        {left && (
          <div
            className={cn(
              row,
              "-mt-3 border-t-0 pl-6.5 @min-[42rem]/way:mt-0 @min-[42rem]/way:text-xs @min-[42rem]/way:leading-4",
            )}
          >
            <span className="@min-[42rem]/way:hidden">
              {[left.before, left.after].filter(Boolean).join(" ")}
            </span>
            <span className="hidden @min-[42rem]/way:inline">{left.before} </span>
            {left.figure && (
              <span className={cn(atEnd, value)}>
                <Written figure={left.figure} />
              </span>
            )}
            {left.after && <span className="hidden @min-[42rem]/way:inline"> {left.after}</span>}
          </div>
        )}
      </div>
    </li>
  );
}

type WayAsideProps = {
  texts: WayTexts;
  /** Where the target and the end stand, in px from the plot's top. */
  y: { target: number; end: number };
  height: number;
  tier: LaneTier | undefined;
  /** Whether there is a step to pick, picked or not: its place is kept, so picking moves nothing. */
  steps: boolean;
  /** Marks stand between the plot and the marks of time: one row more. */
  under: boolean;
  locale: Intl.LocalesArgument;
  /** How its answer is written, a function given the value alone (`ChartFormat.value`). */
  format: Intl.NumberFormatOptions | ((value: number) => string) | undefined;
  masked: boolean;
};

/** The words of a way: how far it is from its target, and what each of its marks is. */
export function WayAside({
  texts,
  y,
  height,
  tier,
  steps,
  under: marksUnder,
  locale,
  format,
  masked,
}: WayAsideProps) {
  const { answer, target, reached, ahead, range, next, left, rise, by } = texts;
  if (!answer || !target) return null;
  const lines = (item: WayItem | undefined) =>
    item ? linesOf(`${item.about ?? ""} ${wideAs(item)} ${item.label}`, TEXT) * 20 : 0;
  const under = (item: WayItem | undefined) =>
    item ? 20 + (item.label === "" ? 0 : linesOf(item.label, TEXT, "xs") * 16 + 2) : 0;
  const nextHigh = lines(next);
  const high = {
    aim: lines(target) + (reached ? 20 : 0),
    answer:
      UNDER -
      4 +
      (answer.unsaid ? 4 + linesOf(answer.unsaid, 176) * 20 : 0) +
      (steps ? 4 + Math.max(nextHigh, 20) + 16 : 0),
    ends: under(ahead),
    range: lines(range),
    rise: lines(rise),
  };
  const places = placeWords({ ...y, height }, high);
  // The day stands over the measure in a wide chart; where there is no estimate it has none.
  const until = by && <span className={cn(ahead && "@min-[42rem]/way:hidden")}> {by}</span>;
  return (
    <div
      data-slot="time-series-chart-way"
      className={cn(
        "relative col-span-3 col-start-1 mt-3 min-w-0 text-sm leading-5 text-fg-muted",
        marksUnder
          ? "row-start-4 @min-[42rem]/way:row-span-3"
          : "row-start-3 @min-[42rem]/way:row-span-2",
        "@min-[42rem]/way:col-span-1 @min-[42rem]/way:col-start-4 @min-[42rem]/way:row-start-1 @min-[42rem]/way:mt-0 @min-[42rem]/way:min-h-(--foot) @min-[42rem]/way:w-(--column)",
      )}
      style={{ "--foot": `${places.foot}px`, "--column": `${COLUMN}px` } as CSSProperties}
    >
      <p
        className={cn(
          placed,
          "flex items-baseline justify-between gap-3 pb-2.5 @min-[42rem]/way:block @min-[42rem]/way:pb-0 @min-[42rem]/way:pl-6",
        )}
        style={placeAt(places.answer)}
      >
        <span>{answer.words} </span>
        <span
          data-slot="time-series-chart-way-answer"
          className={cn(
            "text-xl leading-none font-medium",
            "@min-[42rem]/way:-ml-0.5 @min-[42rem]/way:block @min-[42rem]/way:text-2xl @min-[42rem]/way:leading-9 @min-[42rem]/way:tracking-tight",
            answer.good?.text ?? "text-fg",
          )}
        >
          {answer.reached ?? (
            <>
              <RollingFigure value={answer.value} locale={locale} format={format} masked={masked} />
              {answer.counted && (
                <span className="text-base tracking-normal"> {answer.counted}</span>
              )}
            </>
          )}
        </span>
      </p>
      <ul>
        {answer.unsaid && (
          <li className={cn(placed, row)} style={placeAt(places.answer + UNDER)}>
            <span className="@min-[42rem]/way:block @min-[42rem]/way:w-44">{answer.unsaid}</span>
          </li>
        )}
        <Item item={target} at={places.aim} after={until} />
        {reached && <Item item={reached} at={places.aim + lines(target)} />}
        {ahead && <Item item={ahead} at={places.ends} small />}
        {range && <Item item={range} at={places.range} />}
        {rise && <Item item={rise} at={places.rise} className={tier && laneFrom[tier].among} />}
        <StepItem step={next && { next, left }} at={places.answer + UNDER} masked={masked} />
      </ul>
    </div>
  );
}

/** Across the chart's grid with the measure beside its plot, and in a wide chart the words too. */
export const besideWay = "col-span-3 @min-[42rem]/way:col-span-4";

/** By when: at the head of what stands beside the plot, on the line of today's words. */
export function WayDay({ children, className }: { children: string; className?: string }) {
  return (
    <span
      className={cn(
        "col-start-3 text-sm leading-5 font-medium whitespace-nowrap text-fg",
        atHead,
        className,
      )}
      style={{ marginTop: LANE - LANE_FOOT - 20 }}
    >
      {children}
    </span>
  );
}

/** The measure beside the plot, and in a wide chart by when over it: in a narrow one a row says it. */
export function WayBeside({
  day,
  ...measure
}: Parameters<typeof WayMeasure>[0] & { day: string | undefined }) {
  return (
    <>
      {day !== undefined && <WayDay className="hidden @min-[42rem]/way:block">{day}</WayDay>}
      <div className="relative col-start-3 row-start-1 h-(--chart-height) w-3">
        <WayMeasure {...measure} />
      </div>
    </>
  );
}
