"use client";

import { HelpCircleIcon } from "@hugeicons/core-free-icons";
import {
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useMemo,
} from "react";

import { Icon } from "@/components/icon/icon";
import { Link } from "@/components/link/link";
import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MASK_LENGTH, MaskedValue } from "@/components/masked/masked-glyphs";
import { listNotes } from "@/components/time-series-chart/marker-layer";
import { overAYear } from "@/internal/chart/frame";
import { MarkChip, NO_SYMBOL } from "@/internal/chart/mark-chip";
import { Readout } from "@/internal/chart/readout";
import { signedFormat } from "@/internal/chart/steps";
import { daysText } from "@/internal/chart/stretches";
import { type TimeInterval, unitStart } from "@/internal/chart/time";
import { type UsualBetter, type UsualColors, usualPaint } from "@/internal/chart/usual";
import { plainPress } from "@/internal/link-click";
import { textWidth } from "@/internal/text-width";
import { useZone } from "@/internal/use-zone";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import {
  directionOf,
  type ImpactDay,
  type ImpactEvent,
  type PlacedEvent,
  readImpact,
} from "./impact";

/** What an `ImpactStairs` and an `ImpactFan` take alike. */
export type ImpactProps = Omit<ComponentProps<"figure">, "children"> & {
  /** The days of the figure, oldest first, each with what was counted and what is usual. */
  data: readonly ImpactDay[];
  /**
   * What was done and what happened, in any order, each with what came of it (`result`). Give all of
   * them: how many moved nothing is half of the answer.
   */
  events: readonly ImpactEvent[];
  /** What the figure is, for assistive tech: „Einnahmen pro Tag“. */
  label: string;
  /** What stands between two of the days. By default read off them: a day, a week, a month. */
  interval?: TimeInterval;
  /**
   * How an amount is written: `{ style: "currency", currency: "EUR" }`. Its sign comes with it. Each
   * is rounded for itself, as is their sum: written without cents, they may differ from it by one.
   */
  format?: Intl.NumberFormatOptions;
  /** Which side of the usual is good news: `less` for cancellations, `neither` where none is. */
  better?: UsualBetter;
  /** `status`, the default: green for good news, red for bad. `accent`: Indigo for the green. */
  colors?: UsualColors;
  /**
   * The answer in a sentence, over the drawing. By default how many of the events moved the figure;
   * `null` where the page says it already.
   */
  summary?: ReactNode;
  /**
   * A click on a link of an event (`href`), before the browser follows it: keep it there with
   * `preventDefault()` to open the event beside the page. Clicks that ask for a new tab don't come
   * here.
   */
  onEventClick?: (event: ImpactEvent, click: MouseEvent<HTMLAnchorElement>) => void;
  /**
   * The event that is open or pointed at somewhere else on the page, in the pane beside it for example:
   * one of `events`, the same object. Its mark is lit in Indigo here too, without a readout, until one
   * is pointed at in the figure itself.
   */
  active?: ImpactEvent | null;
  /**
   * Hides the amounts behind glyphs. Their signs and the drawing stay: they say what was more than
   * what, and nothing of its size. Left out, it follows the nearest `MaskProvider`.
   */
  masked?: boolean;
  /** Whether the drawing draws itself in once. */
  drawIn?: boolean;
  /** The language of dates and amounts. By default that of the nearest `LocaleProvider`. */
  locale?: string;
  /** The zone the days are in. By default the reader's. */
  timeZone?: string;
};

type Written = Pick<
  ImpactProps,
  | "data"
  | "events"
  | "interval"
  | "format"
  | "better"
  | "colors"
  | "onEventClick"
  | "active"
  | "masked"
  | "locale"
  | "timeZone"
>;

/** What both drawings read: the days and events in their places, and how each is written. */
export function useImpact({
  data,
  events,
  interval,
  format,
  better,
  colors,
  masked: maskedProp,
  locale,
  timeZone,
  onEventClick,
  active,
}: Written) {
  const { messages, tag } = useLocale();
  const zone = useZone(timeZone);
  const masked = useMasked(maskedProp);
  const language = locale ?? tag;
  const impact = useMemo(
    () => readImpact(data, events, { interval, zone }),
    [data, events, interval, zone],
  );
  const lit = active ? events.indexOf(active) : -1;
  // Kept while a mark is read: nothing of it depends on which.
  return useMemo(() => {
    const write = signedFormat(language, format);
    const unit = maskUnit(language, format);
    const sign = (amount: number) => (write(amount) === write(0) ? "" : amount < 0 ? "−" : "+");
    const { until, nothingNoted, soFar } = messages.charts;
    const { clock, frame } = impact;
    const { spans } = frame;
    // The times of the frame are the chart's own: days of the calendar, whatever zone they are read in.
    const yearOf = (time: number) => unitStart(time, "year", clock.zone);
    const days = (from: number, to: number) => {
      const outside = from < frame.start || to >= frame.end;
      const years = () => new Set([from, to, frame.start, frame.end - 1].map(yearOf)).size;
      // What lies outside the days of the figure says its year, where they are not all in it.
      const withYear = overAYear(frame) || (outside && years() > 1);
      return daysText(from, to, { ...{ until, withYear }, zone: clock.zone, locale: language });
    };
    return {
      ...{ impact, masked, unit, sign, colors, better, onEventClick, soFar },
      ...{ messages, language },
      /** The key of the event that is lit from outside. */
      active: lit === -1 ? null : lit,
      words: messages.impact,
      /** An amount with its sign, in words that hold nothing of it where it is hidden. */
      said: (amount: number) =>
        masked ? `${sign(amount)} ${messages.masked.hidden}`.trim() : write(amount),
      write,
      /** What stands before the amount of one that is still growing. */
      openOf: ({ own }: PlacedEvent) => (own.incomplete ? `${soFar} ` : ""),
      nameOf: ({ own }: PlacedEvent) => own.label ?? nothingNoted,
      shortOf: ({ own }: PlacedEvent) => own.short ?? own.label ?? nothingNoted,
      /** The day it happened, and the days its amount is counted over. */
      dayOf: ({ time }: PlacedEvent) => days(time, time),
      daysOf: ({ from, to }: PlacedEvent) => days(spans[from]![0], spans[to]![1] - 1),
      /** What came of one that has no amount. */
      verdictOf: ({ result }: PlacedEvent) =>
        result === "moved"
          ? undefined
          : result === "chance"
            ? messages.timeline.chance
            : messages.impact.one[result],
    };
  }, [impact, masked, language, format, better, colors, onEventClick, messages, lit]);
}

export type View = ReturnType<typeof useImpact>;

/** Its symbol: what the caller gave it, a question mark where nothing is noted. */
const symbolOf = ({ own }: PlacedEvent) =>
  own.icon ?? (own.label === undefined ? HelpCircleIcon : NO_SYMBOL);

/** An amount with its sign, in the colour that says whether it is good news. */
export function Amount({
  view,
  value,
  plain = false,
  className,
}: {
  view: View;
  value: number;
  /** In the text's own colour: a sum of good and bad news is neither. */
  plain?: boolean;
  className?: string;
}) {
  const { masked, sign, unit, write, better, colors, messages } = view;
  return (
    <span
      data-slot="impact-amount"
      className={cn(
        "font-medium whitespace-nowrap",
        plain || sign(value) === ""
          ? "text-fg"
          : usualPaint(directionOf(value), better, colors).text,
        className,
      )}
    >
      {masked ? (
        <>
          {/* Which way it went stays, or the colour alone would say it. */}
          {sign(value)}
          <MaskedValue unit={unit} />
          <span className="sr-only">{messages.masked.hidden}</span>
        </>
      ) : (
        write(value)
      )}
    </span>
  );
}

/** An amount that may still grow says so before it. */
export const SoFar = ({ view, event }: { view: View; event: PlacedEvent }) =>
  event.own.incomplete ? <span className="text-fg-muted">{view.openOf(event)}</span> : null;

/** The font size of the words, in px: `text-sm`. */
export const TEXT = 13.5;

/** About how wide an `Amount` is, in px. Of one that is hidden it says nothing. */
export function amountWidth({ masked, unit, write }: View, amount: number): number {
  // A glyph is as wide as an N.
  const text = masked ? `+${unit.before}${"N".repeat(MASK_LENGTH)}${unit.after}` : write(amount);
  return textWidth(text, TEXT);
}

/** What a click on a link of an event does besides following it. */
const followed = (view: View, event: PlacedEvent) =>
  view.onEventClick &&
  ((click: MouseEvent<HTMLAnchorElement>) => {
    if (plainPress(click)) view.onEventClick?.(event.own, click);
  });

const chosenName = "aria-current:text-accent";

/** What it was: a link where it leads somewhere. */
export function Name({
  view,
  event,
  short = false,
  tabIndex,
  className,
}: {
  view: View;
  event: PlacedEvent;
  short?: boolean;
  tabIndex?: number;
  className?: string;
}) {
  const words = short ? view.shortOf(event) : view.nameOf(event);
  const { href } = event.own;
  const current = view.active === event.key || undefined;
  return href ? (
    <Link
      href={href}
      variant="quiet"
      tabIndex={tabIndex}
      aria-current={current}
      onClick={followed(view, event)}
      className={cn("text-fg decoration-line hover:decoration-current", className, chosenName)}
    >
      {words}
    </Link>
  ) : (
    <span
      aria-current={current}
      className={cn(
        event.own.label === undefined ? "text-fg-muted" : "text-fg",
        className,
        chosenName,
      )}
    >
      {words}
    </span>
  );
}

/** Its raised chip, for the eye and the pointer: its words stand elsewhere. */
export function Chip({ view, event, lit }: { view: View; event: PlacedEvent; lit: boolean }) {
  const { key, own } = event;
  const marker = { at: own.at, label: view.nameOf(event), icon: symbolOf(event), href: own.href };
  return (
    <span aria-hidden data-slot="impact-chip" className="flex">
      <MarkChip
        days={[key]}
        markers={[{ ...marker, key, own: marker }]}
        lit={lit}
        className={view.active === key ? "text-accent [--mark:var(--lf-accent)]" : undefined}
        onMarkerClick={view.onEventClick && ((_, click) => view.onEventClick?.(own, click))}
      />
    </span>
  );
}

/** What is known of one or a few events, on Ink. The place is the caller's. */
export function Sheet({
  view,
  events,
  title,
}: {
  view: View;
  events: readonly PlacedEvent[];
  title: string;
}) {
  const notes = events.map((event) => ({
    key: String(event.key),
    label: view.nameOf(event),
    kind: event.own.incomplete ? view.soFar : view.verdictOf(event),
    icon: symbolOf(event),
    color: "var(--lf-text-muted)",
    ...(event.result === "moved" && {
      value: view.masked ? view.messages.masked.hidden : view.write(event.amount),
      // Which way it went stays.
      masked: view.masked && { before: view.sign(event.amount), after: "" },
    }),
  }));
  return <Readout title={title} {...listNotes(notes, false, view.messages.charts.others)} />;
}

/** How long a name is written in one line, in px. */
const LINE = 440;

/** The whole name of an event that has a shorter one beside its mark, on Ink. */
export function WholeName({ view, event }: { view: View; event: PlacedEvent }) {
  const label = view.nameOf(event);
  return textWidth(label, TEXT) <= LINE ? (
    <Readout title={label} />
  ) : (
    <Readout
      notes={[{ key: "name", label, icon: symbolOf(event), color: "var(--lf-text-muted)" }]}
    />
  );
}

/** What a sum is called, and whether it may still grow: with one of its parts it does. */
function sumOf({ impact, language, sign, soFar, words }: View, value: number) {
  const name = words.together(sign(value) === "" ? "even" : directionOf(value));
  return {
    name,
    /** At the start of a row. */
    heading: name.slice(0, 1).toLocaleUpperCase(language) + name.slice(1),
    open: impact.moved.some(({ own }) => own.incomplete) ? `${soFar} ` : "",
  };
}

/** What all of it came to. */
export function Total({
  view,
  value,
  className,
  style,
}: {
  view: View;
  value: number;
  className?: string;
  /** For its place. */
  style?: CSSProperties;
}) {
  const { name, open } = sumOf(view, value);
  return (
    <div data-slot="impact-total" className={cn("whitespace-nowrap", className)} style={style}>
      <div className="text-sm leading-6 text-fg-muted">
        {open}
        <Amount view={view} value={value} plain className="text-lg leading-6" />
      </div>
      <div className="text-xs text-fg-muted">{name}</div>
    </div>
  );
}

const row =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2.5 border-b border-hairline py-2 text-sm";

/** What moved it, a row each with whole titles: where the drawing has no room for names. */
export function MovedList({
  view,
  events,
  read,
  onRead,
  total,
  className,
}: {
  view: View;
  events: readonly PlacedEvent[];
  read?: number;
  onRead?: (key: number | null) => void;
  /** The last row adds them up. */
  total?: number;
  className?: string;
}) {
  return (
    <ul data-slot="impact-list" className={cn("border-t border-hairline", className)}>
      {events.map((event) => (
        <li
          key={event.key}
          className={cn(row, total === undefined && "last:border-b-0")}
          onPointerEnter={() => onRead?.(event.key)}
          onPointerLeave={() => onRead?.(null)}
        >
          <span className="-my-0.5">
            <Chip view={view} event={event} lit={(read ?? view.active) === event.key} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-pretty wrap-anywhere">
              <Name view={view} event={event} />
            </span>
            <span className="text-xs text-fg-muted">{view.daysOf(event)}</span>
          </span>
          <span>
            <SoFar view={view} event={event} />
            <Amount view={view} value={event.amount} className="tabular-nums" />
          </span>
        </li>
      ))}
      {total !== undefined && events.length > 1 && (
        <li className={cn(row, "border-b-0")}>
          <span className="w-6" />
          <span className="text-fg-muted">{sumOf(view, total).heading}</span>
          <span className="text-fg-muted">
            {sumOf(view, total).open}
            <Amount view={view} value={total} plain className="tabular-nums" />
          </span>
        </li>
      )}
    </ul>
  );
}

/** Events by kind, those with the most first: which kinds were many and moved nothing. */
export function KindList({
  view,
  events,
  className,
}: {
  view: View;
  events: readonly PlacedEvent[];
  className?: string;
}) {
  const kinds = [...new Set(events.map(({ own }) => own.kind))]
    .map((kind) => [kind, events.filter(({ own }) => own.kind === kind)] as const)
    .toSorted(
      ([a, own], [b, other]) =>
        // Those without a kind are the rest, at the end.
        Number(a === undefined) - Number(b === undefined) || other.length - own.length,
    );
  return (
    <div data-slot="impact-kinds" className={cn("gap-x-8 text-sm", className)}>
      {kinds.map(([kind, own]) => (
        <section key={kind ?? ""} className="mb-4 break-inside-avoid last:mb-0">
          {(kinds.length > 1 || kind !== undefined) && (
            <p className="flex items-center gap-2 border-b border-hairline pb-1.5 text-fg-body">
              <Icon icon={symbolOf(own[0]!)} size={15} />
              {kind ?? view.words.noKind}
              <span className="ml-auto text-fg-muted tabular-nums">{own.length}</span>
            </p>
          )}
          <ul className="mt-1.5 flex flex-col gap-1">
            {own.map((event) => (
              <li key={event.key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 leading-5">
                <span className="min-w-14 text-fg-muted">{view.dayOf(event)}</span>
                <span className="text-pretty wrap-anywhere">
                  <Name view={view} event={event} className="text-fg-body" />
                  {event.result !== "chance" && (
                    <span className="text-fg-muted">, {view.verdictOf(event)}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The answer in a sentence, over the drawing. */
export function Summary({
  view: { words, impact },
  summary,
  className,
}: {
  view: View;
  summary: ReactNode;
  className?: string;
}) {
  if (summary === null || summary === false || summary === "") return null;
  return (
    <figcaption
      data-slot="impact-summary"
      className={cn("text-base font-medium text-pretty text-fg", className)}
    >
      {summary ?? words.answer(impact.told, impact.events, impact.unnoted)}
    </figcaption>
  );
}
