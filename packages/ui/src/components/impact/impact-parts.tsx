"use client";

import { HelpCircleIcon } from "@hugeicons/core-free-icons";
import {
  type ComponentProps,
  type CSSProperties,
  memo,
  type MouseEvent,
  type ReactNode,
  useMemo,
  useRef,
} from "react";

import { Icon } from "@/components/icon/icon";
import { Link } from "@/components/link/link";
import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MASK_LENGTH, MaskedValue } from "@/components/masked/masked-glyphs";
import { listNotes } from "@/components/time-series-chart/marker-layer";
import { forcedMark } from "@/internal/chart/forced-colors";
import { overAYear } from "@/internal/chart/frame";
import { MarkChip, NO_SYMBOL } from "@/internal/chart/mark-chip";
import { SIZE } from "@/internal/chart/path";
import { Readout } from "@/internal/chart/readout";
import { signedFormat } from "@/internal/chart/steps";
import { daysText } from "@/internal/chart/stretches";
import { type TimeInterval, unitStart } from "@/internal/chart/time";
import { type UsualBetter, type UsualColors, usualPaint } from "@/internal/chart/usual";
import { plainPress } from "@/internal/link-click";
import { tabular, textWidth } from "@/internal/text-width";
import { useZone } from "@/internal/use-zone";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import {
  calledOf,
  directionOf,
  type ImpactActive,
  type ImpactDay,
  type ImpactEvent,
  type PlacedEvent,
  readImpact,
} from "./impact";
import { type Linked, type OnRead, ROW } from "./impact-reading";
import { type ImpactWords, impactWords } from "./impact-words";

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
   * The `key` of the event that is open or pointed at somewhere else on the page, in the pane beside it
   * for example. Its mark is lit in Indigo here too, without a readout, until one is pointed at in the
   * figure itself.
   */
  active?: string | null;
  /**
   * Told which event is read and by what (`by`: the mouse, a finger or the keys), and null when none is
   * any longer, whatever it was read by. It is told again where the same event is read in another way:
   * a finger that presses what the mouse was on, or the mouse gone from what the keys had led to.
   * Two figures may share one state through this and `active`: then only one of them is read at a time.
   * They know of each other by the event alone: where both are read on the same one, what is told last
   * counts, its `by` and its end too.
   */
  onActiveChange?: (active: ImpactActive | null) => void;
  /**
   * Hides the amounts behind glyphs. Their signs and the drawing stay: they say what was more than
   * what, and nothing of its size. Left out, it follows the nearest `MaskProvider`.
   */
  masked?: boolean;
  /**
   * Hides the signs with the amounts, and their colour, for a page that hides an amount whole. The sum
   * then says „Summe“ and not which way it went. The drawing stays as it is, which way a step goes
   * with it. Without `masked` it does nothing.
   */
  maskSign?: boolean;
  /** The figure's own words, for one worded without a `LocaleProvider`, or for what it is about. */
  words?: ImpactWords;
  /** Whether the drawing draws itself in once. */
  drawIn?: boolean;
  /** The language of dates and amounts. By default that of the nearest `LocaleProvider`. */
  locale?: string;
  /** The zone the days are in. By default the reader's. */
  timeZone?: string;
};

/**
 * What both drawings read: the days and events in their places, how each is written, and which one is
 * lit from outside. What is left of the props is the figure's own.
 */
export function useImpact({
  data,
  events,
  interval,
  format,
  better,
  colors,
  masked: maskedProp,
  maskSign = false,
  words: wordsProp,
  locale,
  timeZone,
  onEventClick,
  active,
  onActiveChange,
  ...figure
}: Omit<ImpactProps, "label" | "summary" | "drawIn" | "className">) {
  const { messages, tag } = useLocale();
  const words = useMemo(() => impactWords(messages, wordsProp), [messages, wordsProp]);
  const zone = useZone(timeZone);
  const masked = useMasked(maskedProp);
  const language = locale ?? tag;
  const impact = useMemo(
    () => readImpact(data, events, { interval, zone }),
    [data, events, interval, zone],
  );
  // Kept while a mark is read or lit: nothing of it depends on which.
  const view = useMemo(() => {
    const write = signedFormat(language, format);
    const unit = maskUnit(language, format);
    /** Whether it is hidden which way an amount went: then nothing says it, no word and no colour. */
    const wayless = masked && maskSign;
    const sign = (amount: number) =>
      wayless || write(amount) === write(0) ? "" : amount < 0 ? "−" : "+";
    const { until } = messages.charts;
    const { nothingNoted, soFar } = words;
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
      ...{ impact, masked, wayless, unit, sign, colors, better, onEventClick, soFar },
      ...{ messages, language, words },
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
      verdictOf: ({ result }: PlacedEvent) => (result === "moved" ? undefined : words.one[result]),
    };
  }, [impact, masked, maskSign, language, format, better, colors, onEventClick, messages, words]);
  const at =
    active == null ? -1 : events.findIndex((own, key) => calledOf({ own, key }) === active);
  const linked: Linked = { active: active ?? null, onActiveChange };
  return { view, active: at === -1 ? null : at, linked, figure };
}

export type View = ReturnType<typeof useImpact>["view"];

/**
 * Whether an event is lit: the one that is read in the figure, else the one that is lit from outside,
 * which is Indigo as long as it is.
 */
export const lightOf =
  (read: number | null | undefined, active: number | null) => (key: number) => ({
    lit: (read ?? active) === key,
    current: active === key,
  });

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
          {/* Which way it went stays, or the colour alone would say it: without the one it has none. */}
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

/** That of a sum, and of what stands under it, in px: `text-lg` and `text-xs`. */
const [LARGE, SMALL] = [20, 12];

/**
 * About how wide an `Amount` is, in px, on its own or in a column of them (`tabular-nums`). Of one that
 * is hidden it says nothing.
 */
export function amountWidth(
  { masked, wayless, unit, write }: View,
  amount: number,
  { size = TEXT, column = false } = {},
): number {
  // A glyph is as wide as an N.
  const text = masked
    ? `${wayless ? "" : "+"}${unit.before}${"N".repeat(MASK_LENGTH)}${unit.after}`
    : write(amount);
  return textWidth(column ? tabular(text) : text, size);
}

/** What a click on a link of an event does besides following it. */
const followed = (view: View, event: PlacedEvent) =>
  view.onEventClick &&
  ((click: MouseEvent<HTMLAnchorElement>) => {
    if (plainPress(click)) view.onEventClick?.(event.own, click);
  });

/** The box the outlines of a drawing are written in, stretched over the plot. */
export const drawing = {
  "aria-hidden": true,
  viewBox: `0 0 ${SIZE} ${SIZE}`,
  preserveAspectRatio: "none",
  className: "absolute inset-0 size-full overflow-visible",
} as const;

/** What it was: a link where it leads somewhere. */
export function Name({
  view,
  event,
  as = view.nameOf(event),
  current = false,
  tabIndex,
  className,
}: {
  view: View;
  event: PlacedEvent;
  /** What it is written as, where the whole name has no room: a short one, or the beginning of it. */
  as?: string;
  current?: boolean;
  tabIndex?: number;
  className?: string;
}) {
  const whole = view.nameOf(event);
  // Whoever hears it has no way to point at it: the whole name follows a short one, where it isn't in it.
  const words =
    as === whole ? (
      whole
    ) : (
      <>
        <span aria-hidden>{as}</span>
        <span className="sr-only">
          {whole.includes(as.replace(/…$/, "")) ? whole : `${as}: ${whole}`}
        </span>
      </>
    );
  const { href } = event.own;
  return href ? (
    <Link
      href={href}
      variant="quiet"
      tabIndex={tabIndex}
      aria-current={current || undefined}
      onClick={followed(view, event)}
      className={cn(
        "text-fg decoration-line hover:decoration-current",
        className,
        current && "text-accent decoration-current",
      )}
    >
      {words}
    </Link>
  ) : (
    <span
      aria-current={current || undefined}
      className={cn(
        event.own.label === undefined ? "text-fg-muted" : "text-fg",
        className,
        current && "text-accent",
      )}
    >
      {words}
    </span>
  );
}

/** The light under a lit chip, as `MarkChip` has it. */
const markGlow =
  "before:absolute before:inset-0 before:rounded-full before:shadow-[0_3px_14px_1px_color-mix(in_oklab,var(--mark)_38%,transparent)] forced-colors:before:hidden";
const inIndigo = "text-accent [--mark:var(--lf-accent)]";

/** Its raised chip, for the eye and the pointer: its words stand elsewhere. */
export function Chip({
  view,
  event,
  lit,
  current,
}: { view: View; event: PlacedEvent } & ReturnType<ReturnType<typeof lightOf>>) {
  const { key, own } = event;
  const marker = { at: own.at, label: view.nameOf(event), icon: symbolOf(event), href: own.href };
  return (
    <span aria-hidden data-slot="impact-chip" className="flex">
      <MarkChip
        days={[key]}
        markers={[{ ...marker, key, own: marker }]}
        lit={lit}
        className={current ? inIndigo : undefined}
        onMarkerClick={view.onEventClick && ((_, click) => view.onEventClick?.(own, click))}
      />
    </span>
  );
}

/**
 * The face of a count that opens what it counts, in a button that is a `group`: raised, and pressed in
 * while that is open. It is lit where the event lit from outside is one of those it counts.
 */
export function Count({ count, lit }: { count: number; lit: boolean }) {
  return (
    <span
      data-lit={lit || undefined}
      className={cn(
        "relative inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1 text-xs leading-none font-medium",
        "bg-raised depth-raised text-fg-body transition-[scale,color,box-shadow] spring-seat",
        lit && `${inIndigo} ${markGlow}`,
        "group-hover:depth-raised-hover group-hover:text-fg group-hover:spring-snap motion-safe:group-active:scale-94",
        "group-data-panel-open:bg-pressed group-data-panel-open:depth-pressed group-data-panel-open:text-fg",
        "group-data-popup-open:bg-pressed group-data-popup-open:depth-pressed group-data-popup-open:text-fg",
        forcedMark.chip,
      )}
    >
      {count}
    </span>
  );
}

/** What is known of one or a few events, on Ink. The place is the caller's. */
export function Sheet({
  view,
  events,
  title,
  wraps,
}: {
  view: View;
  events: readonly PlacedEvent[];
  title: string;
  /** It keeps to the room of `--readout-before`. */
  wraps?: boolean;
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
  const listed = listNotes(notes, false, view.messages.charts.others);
  return <Readout title={title} wraps={wraps} {...listed} />;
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
function sumOf({ impact, language, sign, soFar, wayless, words }: View, value: number) {
  const name = wayless
    ? words.sum
    : words.together(sign(value) === "" ? "even" : directionOf(value));
  return {
    name,
    /** At the start of a row. */
    heading: name.slice(0, 1).toLocaleUpperCase(language) + name.slice(1),
    open: impact.moved.some(({ own }) => own.incomplete) ? `${soFar} ` : "",
  };
}

/** After the count of some steps: that there are so many more, and what they came to. */
export function Some({
  view,
  events,
  alone,
  className,
}: {
  view: View;
  events: readonly PlacedEvent[];
  /** No other step has words, so there are none they would be „weitere“ to. */
  alone: boolean;
  className?: string;
}) {
  const { words, soFar } = view;
  return (
    <span className={className}>
      <span className="text-fg-body">{words.steps(events.length, alone)}</span>{" "}
      {events.some(({ own }) => own.incomplete) && `${soFar} `}
      <Amount view={view} value={events.reduce((sum, { amount }) => sum + amount, 0)} plain />
    </span>
  );
}

/** What all of it came to. */
export function Total({
  view,
  value,
  room = Infinity,
  className,
  style,
}: {
  view: View;
  value: number;
  /** How wide it may be, in px: a sum that is wider is written smaller, then under „bisher“. */
  room?: number;
  className?: string;
  /** For its place. */
  style?: CSSProperties;
}) {
  const { name, open } = sumOf(view, value);
  const wide = textWidth(open, TEXT) + amountWidth(view, value, { size: LARGE }) > room;
  return (
    <div
      data-slot="impact-total"
      className={cn(!wide && "whitespace-nowrap", className)}
      style={style}
    >
      <div className="text-sm leading-6 text-fg-muted">
        {open}
        <Amount
          view={view}
          value={value}
          plain
          className={wide ? undefined : "text-lg leading-6"}
        />
      </div>
      <div className={cn("text-xs text-fg-muted", textWidth(name, SMALL) > room && "text-wrap")}>
        {name}
      </div>
    </div>
  );
}

const row =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2.5 border-b border-hairline py-2 text-sm";

/** What moved it, a row each with whole titles: where the drawing has no room for names. */
export function MovedList({
  view,
  events,
  light,
  onRead,
  total,
  twice = false,
  className,
}: {
  view: View;
  events: readonly PlacedEvent[];
  light: ReturnType<typeof lightOf>;
  onRead?: OnRead;
  /** The last row adds them up. */
  total?: number;
  /**
   * In two columns, down the first and then the second: under a wide drawing an amount would stand the
   * whole figure away from its name.
   */
  twice?: boolean;
  className?: string;
}) {
  /** The row a finger came down on: a tap reads it, and a scroll that starts there does not. */
  const pressed = useRef<string>(undefined);
  return (
    <ul
      data-slot="impact-list"
      className={cn(
        twice
          ? "grid grid-flow-col grid-cols-2 grid-rows-(--rows) gap-x-10"
          : "border-t border-hairline",
        className,
      )}
      style={
        twice
          ? ({ "--rows": `repeat(${Math.ceil(events.length / 2)}, auto)` } as CSSProperties)
          : undefined
      }
    >
      {events.map((event) => (
        <li
          key={event.id}
          data-slot={ROW}
          className={cn(
            row,
            twice ? "border-t border-b-0" : total === undefined && "last:border-b-0",
          )}
          onPointerEnter={({ pointerType }) => pointerType === "mouse" && onRead?.(event, "mouse")}
          // Again after a finger pressed the row the mouse is on.
          onPointerMove={({ pointerType }) => pointerType === "mouse" && onRead?.(event, "mouse")}
          onPointerLeave={({ pointerType }) => pointerType === "mouse" && onRead?.(null, "mouse")}
          onPointerDown={({ pointerType }) => {
            pressed.current = pointerType === "mouse" ? undefined : event.id;
          }}
          onPointerCancel={() => {
            pressed.current = undefined;
          }}
          onClick={() => {
            if (pressed.current === event.id) onRead?.(event, "touch");
            pressed.current = undefined;
          }}
        >
          <span className="-my-0.5">
            <Chip view={view} event={event} {...light(event.key)} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-pretty wrap-anywhere">
              <Name view={view} event={event} current={light(event.key).current} />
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

/** Kept while another is lit: a year has more than a hundred of them. */
const KindRow = memo(function KindRow({
  view,
  event,
  current,
}: {
  view: View;
  event: PlacedEvent;
  current: boolean;
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 leading-5">
      <span className="min-w-14 text-fg-muted">{view.dayOf(event)}</span>
      <span className="text-pretty wrap-anywhere">
        <Name view={view} event={event} current={current} className="text-fg-body" />
        {event.result !== "chance" && (
          <span className="text-fg-muted">, {view.verdictOf(event)}</span>
        )}
      </span>
    </li>
  );
});

/** Events by kind, those with the most first: which kinds were many and moved nothing. */
export function KindList({
  view,
  events,
  active,
  className,
}: {
  view: View;
  events: readonly PlacedEvent[];
  active: number | null;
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
              <KindRow key={event.id} view={view} event={event} current={active === event.key} />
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
      {summary ??
        words.answer(
          impact.told,
          impact.events,
          impact.unnoted,
          impact.moved.length - impact.told - impact.unnoted,
        )}
    </figcaption>
  );
}
