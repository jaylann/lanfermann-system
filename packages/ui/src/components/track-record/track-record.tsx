"use client";

import { type ComponentProps, type ReactNode, useMemo, useRef, useState } from "react";

import { Icon } from "@/components/icon/icon";
import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MASK_LENGTH, MaskedValue } from "@/components/masked/masked-glyphs";
import { type AmountUnit, useAmount } from "@/internal/chart/amount";
import { chartFormat } from "@/internal/chart/format";
import { known } from "@/internal/chart/scale";
import { signedFormat } from "@/internal/chart/steps";
import type { Direction, UsualColors } from "@/internal/chart/usual";
import { useLive } from "@/internal/presence";
import { useZone } from "@/internal/use-zone";
import { cn } from "@/lib/cn";
import { formatDate, numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";
import { ownWords } from "@/locale/own-words";

import {
  type Figure,
  hasPlace,
  inksOf,
  looks,
  plotVars,
  saidOf,
  toldOf,
  type TrackRecordWords,
} from "./figure";
import {
  inRange,
  isJudged,
  judge,
  type JudgedKind,
  type TrackRecordChance,
  type TrackRecordKind,
} from "./judge";
import { Key } from "./key";
import { inOrder, layoutOf, type Row } from "./layout";
import { type Read, type TrackRecordActive, useReading } from "./reading";
import { ScaleRow, Strip } from "./strip";
import { TriesTable } from "./tries-table";

export type TrackRecordProps = Omit<ComponentProps<"figure">, "children"> & {
  /** The kinds and their tries, in any order: the figure puts first what surely works. */
  data: readonly TrackRecordKind[];
  /**
   * The lowest and the highest value that may be luck alone, as differences from the usual:
   * `[-16, 16]`. It is the caller's to say, since only the caller knows how far the figure moves by
   * itself: what 95 of 100 ordinary days stay within is a good range. What lies beyond it worked, or
   * did the contrary.
   */
  chance: TrackRecordChance;
  /** What the figure shows, in a few words: its accessible name and its table's caption. */
  label: string;
  /**
   * Which side is good news: `more` (the default) for orders or days without a repair, `less` for
   * blood pressure or complaints.
   */
  better?: Direction;
  /**
   * Which two colours say on which side a try lies. `status` (the default) is green for what worked
   * and red for its contrary; `accent` is Indigo in place of the green, for a page that keeps to one
   * hue.
   */
  colors?: UsualColors;
  /** What is counted, for a value that is a number of something: `{ one: "Spende", other: "Spenden" }`. */
  unit?: AmountUnit;
  /** How a value is written, as `Intl.NumberFormat` options; always with its sign. */
  format?: Intl.NumberFormatOptions;
  /** The language of the numbers and days; the `LocaleProvider`'s when left out. */
  locale?: string;
  /**
   * The time zone a `date` that is a moment is written in (`"Europe/Berlin"`): the reader's unless
   * given, and on a server, which does not know it, Berlin's. An ISO date (`2026-11-20`) is that day
   * everywhere.
   */
  timeZone?: string;
  /**
   * How many tries that could be judged a kind needs before it is said to work or not. 3 when left out;
   * those with fewer stand in a group of their own.
   */
  minTries?: number;
  /**
   * Whether the amounts are hidden: the scale then names only the usual, and glyphs stand in the place
   * of what a try brought. The marks and the counts stay: what works is what the figure says. Left out,
   * it follows the nearest `MaskProvider`.
   */
  masked?: boolean;
  /** Whether the marks are uncovered from left to right where the figure first shows. */
  drawIn?: boolean;
  /**
   * The `key` of a try that is pointed at somewhere else on the page, in a chart over time for
   * example: its mark is ringed here too, without a readout.
   */
  active?: string | null;
  /**
   * Told which try is read, by the pointer, a finger or the keys, and null when none is any longer. Two
   * figures may share one state through this and `active`: then only one of them is read at a time.
   */
  onActiveChange?: (active: TrackRecordActive | null) => void;
  /**
   * Told which try a click chose: the one that is read, whose mark is the nearest. Enter on one does the
   * same. A finger reads a try with its first tap and chooses it with the second.
   */
  onTryClick?: (active: TrackRecordActive) => void;
  /** What stands in the place of the figure while there are no kinds. */
  empty?: ReactNode;
  /** The figure's own words, for one worded without a `LocaleProvider`, or for what it is about. */
  words?: Partial<Omit<TrackRecordWords, "outcomes">> & {
    outcomes?: Partial<TrackRecordWords["outcomes"]>;
  };
};

/**
 * A row's columns: narrow, the name and the count over the marks; from 42rem on all three side by side.
 * `--side` (`track-record.css`) is what the first two take with the gaps.
 */
const columns =
  "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 @min-[42rem]/track:grid-cols-[calc(var(--side)-8rem)_6rem_minmax(0,1fr)]";
/** The column of the counts; a phone keeps them under each other as well. */
const counts = "min-w-19 whitespace-nowrap @min-[42rem]/track:min-w-0";
/**
 * What several kinds of tries brought, and which kind works: a row for each kind with every try as a
 * dot at what it brought against the usual, all on one scale. What luck alone may bring lies around
 * the usual as one quiet ground through all rows; a dot beyond it has a colour, and the row says how
 * many of them there are („11 von 13“). So a kind that works stands apart from one that was lucky once,
 * and from one that was only tried often.
 *
 * Use it for the question „what of all we do is worth doing again“: letters and posters, repairs,
 * exercises, whatever was tried several times and brought a figure. For one value before and after per
 * row take a `Dumbbell`, for one part of a whole held against the others an `OutlierList`, for amounts
 * a `BarList`, for states over time a `Tracker`.
 *
 * The kinds stand in the order of how sure one can be of them, not by their best try. Those with fewer
 * than three tries that could be judged stand apart, without a verdict. What is no kind of its own
 * („Alles andere“) stays under them (`last`). A try that is still open has a
 * dashed ring, one on too little data a ring; both have a place and don't count. One nobody knows has
 * no place, and the row says so.
 *
 * A dot stands where it was measured, with two exceptions. One that would lie on the edge of the ground
 * steps off it to its own side, by its half and 2px, 8px at the most, so that nobody has to guess on
 * which side it is. And where very many of one kind are nearly equal they stand in columns and move no
 * further than that. A value far beyond all others stands behind a break in the axis with its figure.
 *
 * Keyboard: the figure is one stop; the arrows walk the tries of a row and lead to the next one. Every
 * try is in a hidden table as well.
 */
export function TrackRecord({
  data,
  chance,
  label,
  better = "more",
  colors = "status",
  unit,
  format,
  locale,
  timeZone,
  minTries = 3,
  masked: maskedProp,
  drawIn = true,
  active,
  onActiveChange,
  onTryClick,
  empty,
  words: wordsProp,
  className,
  style,
  ...props
}: TrackRecordProps) {
  const { messages, tag } = useLocale();
  const language = locale ?? tag;
  const isMasked = useMasked(maskedProp);
  const live = useLive();
  const plot = useRef<HTMLDivElement>(null);
  // It draws itself in once: a row put in another place would otherwise play it again.
  const [drawn, setDrawn] = useState(false);
  const words = useMemo((): TrackRecordWords => {
    const { outcomes, ...own } = wordsProp ?? {};
    return {
      ...ownWords(messages.trackRecord, own),
      outcomes: ownWords(messages.trackRecord.outcomes, outcomes),
    };
  }, [messages, wordsProp]);
  const zone = useZone(timeZone);
  const units = useAmount(unit, format, language);
  const hiddenWord = messages.masked.hidden;

  const [low, high] = inRange(chance);
  // Worked out again only when the caller's props change, not with every mark that is read.
  const figure = useMemo((): Figure => {
    const write = signedFormat(language, format);
    const { maximumFractionDigits: digits = 0 } = numberFormatter(
      language,
      format,
    ).resolvedOptions();
    const amountOf = (value: number) => {
      // The word goes with the number as it is written: „+1 Tag“ for 1,2 without decimals.
      const word = units.unit(Number(Math.abs(value).toFixed(digits)));
      return word ? `${write(value)} ${word}` : write(value);
    };
    const mask = maskUnit(language, format);
    const glyphs = "0".repeat(MASK_LENGTH);
    return {
      words,
      layout: layoutOf(judge(data, { chance: [low, high], better, minTries }), {
        chance: [low, high],
        hidden: isMasked,
        words: (ticks) => {
          const tick = chartFormat(language, { ...format, signDisplay: "exceptZero" }).axisFor(
            ticks,
          );
          return {
            usual: words.usual,
            tick: (value) => tick(value).replace("-", "−"),
            ...(unit && { unit: unit.other }),
          };
        },
        beyondLabel: (value) => (isMasked ? `${mask.before}${glyphs}${mask.after}` : write(value)),
      }),
      count: (value) => numberFormatter(language).format(value),
      amount: ({ tried }) => (isMasked ? hiddenWord : amountOf(tried.value)),
      signed: ({ tried }) => write(tried.value),
      sum: ({ kind: { sum } }) =>
        known(sum) ? (isMasked ? hiddenWord : amountOf(sum)) : undefined,
      masked: isMasked
        ? {
            value: mask,
            amount: unit ? { ...mask, after: `${mask.after} ${unit.other}` } : mask,
          }
        : null,
      date: ({ tried: { date } }) =>
        date === undefined
          ? undefined
          : formatDate(date, { locale: language, ...(zone && { timeZone: zone }) }) || undefined,
      ownRange: (one) => {
        if (!one.tried.chance || isMasked || !isJudged(one)) return undefined;
        const [from, to] = inRange(one.tried.chance);
        return from === low && to === high ? undefined : words.range(write(from), write(to));
      },
    };
  }, [
    data,
    low,
    high,
    better,
    minTries,
    format,
    language,
    zone,
    unit,
    units,
    isMasked,
    hiddenWord,
    words,
  ]);
  const { rows, axis } = figure.layout;

  const { current, shown, said, handlers } = useReading(plot, rows, axis.at, {
    masked: isMasked,
    sentence: (kind, one) =>
      `${kind.name}: ${[one.tried.name, figure.date(one), figure.amount(one), toldOf(one, figure)]
        .filter(Boolean)
        .join(", ")}`,
    active: active ?? null,
    onActiveChange,
    onTryClick,
  });

  // Those with a verdict and those without: a row kept last may begin a group of its own after both.
  const groups: Row[][] = [];
  for (const row of rows) {
    const group = groups.at(-1);
    if (group?.[0]!.judged.sure === row.judged.sure) group.push(row);
    else groups.push([row]);
  }
  const summed = rows.some(({ judged }) => figure.sum(judged) !== undefined);
  const walked = rows.some(hasPlace);
  const head = <ScaleRow figure={figure} />;
  const state = { figure, drawIn: drawIn && !drawn, read: current, active: active ?? null };

  return (
    <figure
      data-slot="track-record"
      aria-label={label}
      className={cn("@container/track min-w-0", className)}
      style={{ ...inksOf(colors), ...style }}
      {...props}
    >
      {rows.length === 0 ? (
        empty
      ) : (
        <>
          <div
            ref={plot}
            data-slot="track-record-plot"
            data-live={live || undefined}
            role="group"
            aria-roledescription={messages.charts.chart}
            // The keys are named only where there is something to walk.
            aria-label={walked ? `${label}. ${onTryClick ? words.hintOpen : words.hint}` : label}
            tabIndex={walked ? 0 : undefined}
            className={cn(
              "relative touch-pan-y rounded-xs track-tiers select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
              onTryClick && shown !== null && "cursor-pointer",
            )}
            style={plotVars(figure.layout)}
            onAnimationEnd={({ animationName }) => animationName === "chart-draw" && setDrawn(true)}
            {...handlers}
          >
            <div
              aria-hidden
              className={cn(columns, "items-end pb-2 text-xs leading-4 text-fg-muted")}
            >
              {/* The head of the first rows shares the line, where they have one. */}
              <span>{!rows[0]!.judged.sure && words.unjudged}</span>
              <span className={counts}>
                <span className="flex items-center gap-1.5 [--disc:10px]">
                  {/* The mark they count. */}
                  <span className={cn("shrink-0 rounded-full", looks.worked)} />
                  {words.worked}
                </span>
                {/* As the sum stands under the count. */}
                {summed && <span className="block">{words.sum}</span>}
              </span>
              <span className="hidden @min-[42rem]/track:block">{head}</span>
            </div>
            {groups.map((group, index) => (
              <div key={index} className={index > 0 ? "mt-6" : undefined}>
                {index > 0 && !group[0]!.judged.sure && (
                  <p aria-hidden className="pb-1 text-xs text-fg-muted">
                    {words.unjudged}
                  </p>
                )}
                <Rows rows={group} head={index === 0 ? head : undefined} {...state} />
              </div>
            ))}
          </div>
          <Key figure={figure} />
          <TriesTable label={label} figure={figure} />
          <p aria-live="polite" className="sr-only">
            {said}
          </p>
        </>
      )}
    </figure>
  );
}

/** Whether a try with a place is one of this row's. */
const has = (row: Row, key: string) => inOrder(row).some((one) => one.key === key);

/** The rows of one group. */
function Rows({
  rows,
  head,
  figure,
  drawIn,
  read,
  active,
}: {
  rows: readonly Row[];
  /** The scale, over the marks of the first row where it has no line of its own. */
  head: ReactNode;
  figure: Figure;
  drawIn: boolean;
  /** The try that is read, and the one that is pointed at elsewhere. */
  read: Read | null;
  active: string | null;
}) {
  const last = rows.findLastIndex(hasPlace);
  return (
    <ul aria-hidden className="flex flex-col">
      {rows.map((row, index) => (
        <li
          key={row.judged.key}
          data-row=""
          className={cn(
            columns,
            "items-baseline border-hairline @min-[42rem]/track:pb-0",
            // With a sum both its columns have two lines, and their first ones stand on one line.
            figure.sum(row.judged) === undefined && "@min-[42rem]/track:items-center",
            hasPlace(row) ? "pb-2" : "pb-1",
            index > 0 && "border-t",
          )}
        >
          <Name judged={row.judged} figure={figure} />
          <Count judged={row.judged} figure={figure} />
          <span className="col-span-full flex flex-col self-stretch @min-[42rem]/track:col-span-1">
            {index === 0 && (
              <span className="pb-1 text-xs leading-4 text-fg-muted @min-[42rem]/track:hidden">
                {head}
              </span>
            )}
            {/* A kind of which nothing is known has no place on the axis, and no empty one. */}
            {hasPlace(row) && (
              <Strip
                row={row}
                first={index === 0}
                last={index === last}
                drawIn={drawIn}
                // Told only what is its own, so that the other rows are not drawn again.
                read={read && has(row, read.key) ? read : null}
                active={active !== null && has(row, active) ? active : null}
                figure={figure}
              />
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A kind's name, and under it what its count leaves out. */
function Name({ judged, figure }: { judged: JudgedKind; figure: Figure }) {
  const { name, icon } = judged.kind;
  const { left } = saidOf(judged, figure);
  const summed = figure.sum(judged) !== undefined;
  return (
    <span className="flex min-w-0 gap-2 pt-2.5 pb-1.5 @min-[42rem]/track:pb-2.5">
      {icon && <Icon icon={icon} size={16} className="mt-0.5 shrink-0 text-fg-muted" />}
      <span className={cn("flex min-w-0 flex-col", !summed && "@min-[42rem]/track:translate-y-px")}>
        <span className="text-control leading-5 wrap-break-word text-fg-body">{name}</span>
        {left.length > 0 && (
          <span className="flex flex-wrap gap-x-3 text-xs text-fg-muted tabular-nums">
            {left.map(({ outcome, text }) => (
              <span key={outcome} className="inline-flex items-center gap-1.5">
                {/* The mark it has in the row, so no key has to name it. */}
                {outcome !== "unknown" && (
                  <span className={cn("shrink-0 rounded-full", looks[outcome])} />
                )}
                {text}
              </span>
            ))}
          </span>
        )}
      </span>
    </span>
  );
}

/** The answer of a row, and under it what all of it came to, where the caller says that. */
function Count({ judged, figure }: { judged: JudgedKind; figure: Figure }) {
  const { masked, sum } = figure;
  const said = sum(judged);
  if (said === undefined) return <Share judged={judged} figure={figure} />;
  return (
    <span
      // Narrow, both end at the edge, so that the counts of all rows stand under each other.
      className={cn(
        counts,
        "flex flex-col items-end @min-[42rem]/track:items-start @min-[42rem]/track:pb-2.5",
      )}
      data-slot="track-record-count"
    >
      <Share judged={judged} figure={figure} level />
      <span
        data-slot="track-record-sum"
        // There is little room under a count: a long word for what is counted is divided, or it would lie
        // on the plot.
        className={cn(
          "max-w-32 text-end text-xs text-wrap text-fg-muted tabular-nums @min-[42rem]/track:max-w-24 @min-[42rem]/track:text-start",
          "wrap-anywhere [hyphenate-limit-chars:15_6_5] supports-[hyphenate-limit-chars:15]:hyphens-auto",
        )}
      >
        {masked ? <MaskedValue unit={masked.amount} /> : said}
      </span>
    </span>
  );
}

/** How many worked, of how many. The first number is the loudest. */
function Share({
  judged,
  figure,
  level = false,
}: {
  judged: JudgedKind;
  figure: Figure;
  /** It stands on the line of the name by itself. */
  level?: boolean;
}) {
  const { instead } = saidOf(judged, figure);
  const { words, count } = figure;
  if (instead !== undefined)
    return (
      <span
        className={cn(
          counts,
          "text-right text-control leading-5 text-fg-muted italic @min-[42rem]/track:text-left",
          !level && "@min-[42rem]/track:translate-y-px",
        )}
      >
        {instead}
      </span>
    );
  return (
    <span
      className={cn(
        counts,
        "flex items-baseline gap-1.5 tabular-nums",
        !level && "@min-[42rem]/track:-translate-y-px",
      )}
    >
      <span className={cn("min-w-7 text-right text-lg", judged.sure ? "text-fg" : "text-fg-muted")}>
        {count(judged.worked)}
      </span>
      <span className="text-sm text-fg-muted">{words.of(count(judged.judged))}</span>
    </span>
  );
}
