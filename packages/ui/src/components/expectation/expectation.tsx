"use client";

import { type ComponentProps, type CSSProperties, useMemo } from "react";

import { ChartSheet, type Saying } from "@/components/time-series-chart/chart-sheet";
import { PointerDot } from "@/components/time-series-chart/pointer-dot";
import { forcedChance, forcedPointer } from "@/internal/chart/forced-colors";
import { pointerFade } from "@/internal/chart/group";
import { lane, laneAt } from "@/internal/chart/lane";
import type { ReadoutContent, ReadoutRow } from "@/internal/chart/readout";
import { useToday } from "@/internal/today";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import {
  answerOf,
  type ExpectationOptions,
  type ExpectationWords,
  glyphsOf,
  type Look,
  spoken,
  useLook,
  widthOf,
  Written,
} from "./look";
import { CutMark, GroundLayer, LineLayer, MomentMark, NowMark } from "./marks";
import { apart, momentOf, plotOf } from "./plot";
import { dayOf, type Standing } from "./reading";
import { datesShown, keyColumns, leftOver, ringShown, shownIn } from "./room";
import { useDay } from "./use-day";
import { Along, DAY, DayTable, eitherWayOf, type End, EndMark, Key, PinWords } from "./words";

export type { ExpectationWords };

export type ExpectationProps = Omit<ComponentProps<"figure">, "children"> &
  ExpectationOptions & {
    /** What is expected, in a few words: the figure's accessible name and the caption of its table. */
    label: string;
    /**
     * The day that counts as today, as an ISO date. The last day that was counted is called „Heute“
     * where it is that day, else by its date, and „in 7 Tagen“ counts from it. The reader's day unless
     * given; on a server nobody knows that one, so pass it where these words have to be right from the
     * first paint.
     */
    today?: string;
    /** The height of the plot in px; the answer over it and the dates under it come on top. */
    height?: number;
    /** Whether the lines draw themselves in, left to right, where another expectation is shown. */
    drawIn?: boolean;
  };

/** From the plot's top to the foot of the words over it, in px. */
const PIN = 6;
/** The height of a readout of two rows, in px. */
const SHEET = 80;
/** The height of a line of the words beside the plot, in px. */
const LINE = 20;

/**
 * We expect this much. From which day on could it be told from chance, and where does it stand?
 * A price that is to bring 12 % more orders, a reminder that is to save missed appointments, new
 * windows that are to save gas: before it begins the day is what there is to say („+12 % wären ab 24.
 * Nov. erkennbar“), or that no day of it is; while it runs, how the change so far stands against
 * chance and where it leads; in the end, what came out.
 *
 * It adds up: each day counts towards the end, so the expected change is a straight line from the
 * start, and chance, the grey ground, opens slowly. The ring is the day the line walks out of it,
 * the filled disc is today and nothing else, dotted is where it leads if it stays so. So today's disc
 * stands lower than its figure until the last day. **What is expected always points up**, a fall
 * that is hoped for as well: several expectations are then read alike, and the figures carry the sign.
 *
 * `chance` is the caller's to work out, as only the page knows how its figure swings: one figure for
 * the last day, or one for each where the days hang on each other; null while nobody can say, and then
 * there is no verdict. `judgedFrom` keeps the first days, which swing far, from being judged. A page
 * that never knows takes a `TimeSeriesChart` with a `target`. For the same in a list or a table take
 * an `ExpectationRow`, to sort a list `readExpectation`.
 *
 * Keyboard: the plot is one stop; the arrows walk the days, Home and End jump, Escape leaves, and
 * each day is said aloud. A visually hidden table holds all of them.
 */
export function Expectation({
  from,
  days: dayCount,
  expected,
  chance,
  judgedFrom,
  measured: changes,
  needs,
  label,
  today: todayProp,
  colors,
  better,
  format,
  unit,
  locale,
  height = 220,
  drawIn = true,
  masked,
  words: wordsProp,
  className,
  ...props
}: ExpectationProps) {
  const look = useLook({
    ...{ from, expected, chance, judgedFrom, needs },
    ...{ colors, better, format, unit, locale, masked },
    ...{ days: dayCount, measured: changes, words: wordsProp },
  });
  const { reading, words, day, change, reach, paint, unit: glyphs } = look;
  const { charts } = useLocale().messages;
  const { days, isKnown, isLeast, now, stage, blank, missing, size } = reading;
  const today = useToday(todayProp);
  const nowDay = today === "" ? null : dayOf(from, today);

  const plot = useMemo(() => plotOf(reading, 1.06, height), [reading, height]);
  const moment = momentOf(reading, plot);
  const disc = now && plot.at(now.n, now.change);
  const nowPaint = now && paint(now.standing);

  /** Which expectation is drawn: with another one the lines run in anew. */
  const shown = `${from} ${days.length} ${expected}`;

  const { lead, tone, rest } = answerOf(look);
  const nowWord = now && (now.n === nowDay ? words.today : day(now.n));
  // Said once for all of them, in the middle from the first cut to the last. Before the first day that
  // was counted and after the last one nothing is cut, and it is said where it has room.
  const [firstCut, lastCut] = [plot.cuts[0], plot.cuts.at(-1)];
  const uncounted = missing > 0 && !blank ? words.notCounted(missing) : null;
  const cut =
    uncounted && firstCut !== undefined && lastCut !== undefined
      ? { x: (firstCut + lastCut) / 2, text: uncounted }
      : null;
  const todayAt = stage === "running" && disc && nowWord ? { x: disc.x, text: nowWord } : null;
  const dates = datesShown({
    today: todayAt,
    ...{ cut, start: day(1), end: day(days.length) },
  });

  // --- what stands at the last day ----------------------------------------------------------------

  // Chance is named at the edge that decides: the one the change has to pass.
  const edge = plot.edge(1) * (now && now.change < 0 ? -1 : 1);
  const ends: { key: End; value: number; text: string }[] = [
    { key: "expected", value: size, text: words.expected(change(size)) },
    { key: "before", value: 0, text: words.before },
  ];
  if (isKnown) ends.push({ key: "chance", value: edge, text: words.chance(change(edge)) });
  if (isLeast) {
    const least = words.eitherWay(reach(Math.abs(edge)));
    ends.push({ key: "chance", value: edge, text: words.chanceAtLeast(least) });
  }
  if (now && (stage === "done" || plot.leads))
    ends.push({
      key: "change",
      value: now.change,
      text: (stage === "done" ? words.measured : words.leads)(change(now.change)),
    });
  const endTone = (key: End) =>
    cn(
      key === "expected" && "text-fg-body",
      key === "change" && cn("font-medium text-fg", nowPaint?.text),
    );
  const places = apart(
    ends.map(({ key, value }) => ({ key, at: plot.y(value) * height })),
    height,
    LINE,
  );
  // Where nobody counted a day there is nothing to add up: only the day it was over.
  const [addedUp, addedUpAfter] = (blank ? DAY : words.addedUp(DAY)).split(DAY);
  const addedUpBy = (
    <>
      {addedUp}
      <span className="font-medium text-fg">{day(days.length)}</span>
      {addedUpAfter}
    </>
  );

  // --- the day that is read -----------------------------------------------------------------------

  // A day nobody counted has no place of its own, and one ahead says nothing without chance.
  const stops = days.flatMap(({ n, missing, change }) =>
    missing || (change === null && !isKnown) ? [] : [n],
  );
  const isRead = stops.length > 0;
  const contentOf = (n: number): ReadoutContent => {
    const { change: value, edge, standing } = days[n - 1]!;
    // From the day since which it is so to the end, which the ring stands on: chance that is given for
    // each day may be narrow for a while and widen again.
    const wouldTell = reading.tells !== null && n >= reading.tells;
    const row = (key: string, text: string, label: string): ReadoutRow => ({
      ...{ key, label, mark: "none", color: "transparent" },
      value: spoken(look, text),
      masked: glyphsOf(look, text),
    });
    const stands = { with: words.beyond, against: words.beyond, within: words.within };
    return {
      title: words.by(day(n), n),
      rows: [
        value === null
          ? row("ahead", change(size, true), wouldTell ? words.wouldTell : words.wouldNotTell)
          : row("change", change(value, true), standing ? stands[standing] : words.change),
        ...(isKnown || isLeast ? [row("chance", eitherWayOf(look, edge), words.byChance)] : []),
      ],
    };
  };
  const sentenceOf = (n: number) => {
    const { title, rows } = contentOf(n);
    return `${title}: ${rows!.map(({ value, label }) => `${value} ${label}`).join(", ")}`;
  };
  const { active, said, box, fit, above, handlers } = useDay({
    ...{ stops, placeOf: plot.x, sentenceOf, masked: glyphs !== undefined },
    // From today, before it begins from the day that could tell.
    from: now?.n ?? moment?.n ?? 1,
  });
  const isAbove = active?.shown === true && above !== undefined;
  // It covers no answer: at the foot of the plot, or at its top where the marked day stands low.
  const isFoot = !moment || moment.at.y < 0.55;
  const shownDay = active ? days[active.index - 1]! : null;
  const x = shownDay ? plot.x(shownDay.n) : 0;
  const saying: Saying | null =
    active?.shown && shownDay
      ? { content: contentOf(shownDay.n), x, before: x > 0.5, lit: false }
      : null;

  return (
    <figure
      data-slot="expectation"
      aria-label={label}
      className={cn("@container/expectation min-w-0 text-sm text-fg-muted", className)}
      {...props}
    >
      <p data-slot="expectation-answer" className="flex flex-wrap items-baseline gap-x-2.5">
        <span className={cn("text-lg leading-7 font-medium text-pretty text-fg", tone)}>
          <Written look={look}>{lead}</Written>
        </span>
        {rest && (
          <span className="leading-5 text-pretty">
            <Written look={look}>{rest}</Written>
          </span>
        )}
        {uncounted && (
          <span className={cn("leading-5", shownIn(leftOver(dates.cut).over))}>{uncounted}</span>
        )}
      </p>
      {/* Narrow, the marks at the last day reach a little past the plot. */}
      <div className="mt-3 grid grid-cols-1 gap-y-1 @max-[35rem]/expectation:pr-2 @[35rem]/expectation:grid-cols-[minmax(0,1fr)_minmax(12.75rem,auto)]">
        <div
          className={cn(
            "@container relative h-5 transition-opacity spring-glide",
            // The side of the date that has no words is as wide as the other, and would make a page scroll.
            "@max-[35rem]/expectation:overflow-x-clip",
            !moment && "@max-[35rem]/expectation:hidden",
            // The readout stands on them there, and what looks out from under it is no sentence.
            isAbove && "opacity-0",
          )}
        >
          {moment && <PinWords look={look} moment={moment} nowDay={nowDay} />}
        </div>
        <p className="pl-6 leading-5 whitespace-nowrap @max-[35rem]/expectation:hidden">
          {addedUpBy}
        </p>
        {/* Positioned: the readout measures from it how much room is before the plot. */}
        <div className="relative">
          <div
            ref={box}
            data-slot="expectation-plot"
            data-scrubbing={active?.shown && active.touch ? "touch" : undefined}
            role="group"
            aria-roledescription={charts.chart}
            aria-label={isRead ? `${label}. ${charts.hintDays}` : label}
            tabIndex={isRead ? 0 : undefined}
            {...handlers}
            className={cn(
              "@container relative mt-1 h-(--expectation-height) touch-pan-y rounded-xs select-none",
              "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
              // The readout may be taller than the plot: over the dates, under a page's bar.
              active?.shown && "z-1",
            )}
            style={{ "--expectation-height": `${height}px` } as CSSProperties}
          >
            <GroundLayer plot={plot} />
            {active && (
              <div
                key={`crosshair-${active.entry}`}
                aria-hidden
                data-shown={active.shown || undefined}
                className={cn(lane, pointerFade)}
              >
                <div className={cn(lane, "chart-follow")} style={laneAt(x)}>
                  <div
                    className={cn(
                      "absolute inset-y-0 right-0 w-px translate-x-1/2 bg-line",
                      forcedPointer,
                    )}
                  />
                </div>
              </div>
            )}
            {/* Another one shown: its lines run in along the days, and out of the ground on its day. */}
            <div key={`lines ${shown}`} aria-hidden className={cn(lane, drawIn && "chart-draw")}>
              <LineLayer reading={reading} plot={plot} paint={paint} />
            </div>
            {plot.cuts.map((cut) => (
              <CutMark key={cut} x={cut} />
            ))}
            {/* Over the cuts: the marked day and today may stand at one. */}
            <div key={`marks ${shown}`} aria-hidden className={cn(lane, drawIn && "chart-draw")}>
              {moment && (
                <MomentMark
                  moment={moment}
                  paint={paint}
                  pin={moment.at.y * height + PIN}
                  // It would hang out of the readout, whose date is another one.
                  pinClassName={cn("transition-opacity spring-glide", isAbove && "opacity-0")}
                  ringClassName={shownIn(ringShown(moment.at.x, disc && disc.x))}
                />
              )}
              {now && <NowMark at={disc!} standing={now.standing} paint={paint} />}
            </div>
            {active && shownDay && (
              <div
                key={`point-${active.entry}`}
                aria-hidden
                data-shown={active.shown || undefined}
                // Smaller than today's disc, which it is not.
                className={cn(lane, pointerFade, "[&_[data-slot=time-series-chart-dot]]:scale-60")}
              >
                <PointerDot
                  x={x}
                  // The ring and today's disc stay what is seen on their own days.
                  up={
                    shownDay.n === moment?.n || shownDay.n === now?.n
                      ? null
                      : 1 - plot.at(shownDay.n, shownDay.change ?? size).y
                  }
                  color={dotColor(look, shownDay)}
                  forced={shownDay.change === null ? "quiet" : "text"}
                />
              </div>
            )}
            <div
              className={lane}
              style={{ top: above || !isFoot ? 0 : Math.max(0, height - SHEET) }}
            >
              <ChartSheet
                {...{ saying, above, plot: box, onFit: fit }}
                strip={0}
                widest={undefined}
              />
            </div>
          </div>
        </div>
        <ul className="mt-1 grid pl-6 @max-[35rem]/expectation:hidden" style={{ height }}>
          {ends.map(({ key, text }) => (
            <li
              key={key}
              className={cn(
                "col-start-1 row-start-1 self-start leading-5 whitespace-nowrap",
                endTone(key),
              )}
              // Half a line up, and one px more: the middle of its letters stands at its place.
              style={{ translate: `0 ${places.get(key)! - LINE / 2 - 1}px` }}
            >
              <Written look={look}>{text}</Written>
            </li>
          ))}
        </ul>
        <p className="@container relative h-5 text-xs leading-5 whitespace-nowrap">
          <span className={cn("absolute left-0", shownIn(dates.start))}>{day(1)}</span>
          {cut && (
            <Along x={cut.x} className={shownIn(dates.cut)}>
              {cut.text}
            </Along>
          )}
          {todayAt && (
            <Along x={todayAt.x} className="font-medium text-fg">
              {todayAt.text}
            </Along>
          )}
          <span className={cn("absolute right-0", shownIn(dates.end))}>{day(days.length)}</span>
        </p>
      </div>
      <div className="mt-2.5 @[35rem]/expectation:hidden">
        <p className="leading-5">{addedUpBy}</p>
        <ul
          className={cn(
            "mt-1 grid justify-start gap-x-6 gap-y-1",
            keyColumns(ends.map(({ text }) => widthOf(look, text))),
          )}
        >
          {ends.map(({ key, text }) => (
            <Key
              key={key}
              className={endTone(key)}
              mark={<EndMark of={key} ink={nowPaint?.ink} isDone={stage === "done"} />}
            >
              <Written look={look}>{text}</Written>
            </Key>
          ))}
          {uncounted && (
            <Key
              className={cn("col-span-full", shownIn(leftOver(dates.cut).under))}
              mark={
                <span className="flex w-full gap-1">
                  <span className={cn("h-3 flex-1 bg-chance", forcedChance)} />
                  <span className={cn("h-3 flex-1 bg-chance", forcedChance)} />
                </span>
              }
            >
              {uncounted}
            </Key>
          )}
        </ul>
      </div>
      <DayTable look={look} label={label} head={charts.time} notYet={charts.notYet} />
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </figure>
  );
}

const dotColor = (
  { paint }: Look,
  { change, standing }: { change: number | null; standing: Standing | null },
): string => {
  if (change === null) return "var(--lf-text-muted)";
  return paint(standing)?.ink ?? "var(--lf-text)";
};
