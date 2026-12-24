"use client";

import { type CSSProperties, memo, type ReactNode, useMemo, useRef } from "react";

import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/popover/popover";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { fixed } from "@/internal/chart/fixed";
import { forcedBetween, forcedPicked, forcedStroke } from "@/internal/chart/forced-colors";
import { pointerFade } from "@/internal/chart/group";
import { arrival } from "@/internal/chart/mark-chip";
import { fixed as placeOf } from "@/internal/chart/path";
import { Readout } from "@/internal/chart/readout";
import { pct } from "@/internal/chart/row-axis";
import { usualPaint } from "@/internal/chart/usual";
import { dotted, line, usualInk } from "@/internal/chart/usual-marks";
import { textWidth } from "@/internal/text-width";
import { cn } from "@/lib/cn";

import {
  besideUsual,
  clearMarks,
  fanHeight,
  fanOf,
  linesOf,
  placed,
  type Places,
  type Row,
  rowsOf,
  shortened,
  STILL,
} from "./fan-shape";
import { directionOf, type PlacedEvent } from "./impact";
import { Others } from "./impact-others";
import {
  Amount,
  amountWidth,
  Chip,
  Count,
  drawing,
  type ImpactProps,
  KindList,
  lightOf,
  MovedList,
  Name,
  Sheet,
  SoFar,
  Summary,
  TEXT,
  Total,
  useImpact,
  type View,
} from "./impact-parts";
import { eventsOf, useReading } from "./impact-reading";

export type ImpactFanProps = ImpactProps;

/** From one row to the next and from the drawing to them, in px, beside words and without. */
const WIDE = { row: 34, roomy: 42, tie: 28 } as const;
const NARROW = { row: 27, tie: 20, high: 260 } as const;
/** How much of a row its name may take, in px. */
const NAME = { most: 280, least: 168 } as const;

/**
 * What was done, each from the same start: how much it had brought after a day, after a week, after
 * two. What stayed within chance lies in its ground, what moved the figure leaves it. So it is seen how
 * fast each came, how long it lasted, and how far beyond chance it went, which a stair along the year
 * (`ImpactStairs`) does not show; when it was stands there only in words.
 *
 * Give each event the days it is looked at (`from`, `to`), also those that moved nothing: their lines
 * are what makes the ground.
 *
 * It judges nothing: `result` says what moved the figure, and the ground is as wide as the lines need
 * that are said to be no more than chance. It never says another thing than the page does.
 */
export function ImpactFan({ label, summary, drawIn = true, className, ...props }: ImpactFanProps) {
  const { view, active, figure } = useImpact(props);
  const { impact, words, better, colors } = view;
  const { total, clock } = impact;

  const { moved, chance, others, listed, fan, rows, outlines } = useMemo(() => {
    const largest = impact.moved.toSorted((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    // One that was counted over no day has no line.
    const [quiet, folded] = [true, false].map((drawn) =>
      impact.others.filter(
        ({ result, sums }) => (result === "chance" && sums.length > 1) === drawn,
      ),
    ) as [PlacedEvent[], PlacedEvent[]];
    const shape = fanOf(largest, quiet);
    return {
      ...{ moved: largest, chance: quiet, others: folded, fan: shape },
      listed: largest.toSorted((a, b) => b.amount - a.amount),
      rows: rowsOf(largest, quiet, shape),
      outlines: new Map([...largest, ...quiet].map((event) => [event.key, shape.lineOf(event)])),
    };
  }, [impact]);
  const still = moved.length === 0;
  const narrow = placed(rows, still ? STILL : NARROW.high, NARROW.row);
  const { named, columns, names, roomy } = useMemo(() => {
    const own = rows.flatMap(({ kind, events }) => (kind === "event" ? events : []));
    const widths = columnsOf(view, own);
    const written = rows.map(({ kind, events: [event] }) =>
      kind === "event"
        ? shortened(view.shortOf(event!), view.dayOf(event!), TEXT, widths.name)
        : undefined,
    );
    const long = written.map(
      (name, at) =>
        name !== undefined &&
        linesOf(name, view.dayOf(rows[at]!.events[0]!), TEXT, widths.name) > 1,
    );
    return {
      ...{ named: own, columns: widths, names: written },
      // Two names of two lines each, one under the other, are told apart by the room between them.
      roomy: long.some((two, at) => two && long[at + 1]),
    };
  }, [view, rows]);
  const wide = placed(rows, fanHeight(moved.length), roomy ? WIDE.roomy : WIDE.row);
  // On a phone the usual has its name in the drawing, where a line leaves it the room.
  const word = !still && chance.length === 0 ? besideUsual(fan, moved, NARROW.high) : null;
  const wordEnd = word === "under" ? fan.at(0) * NARROW.high + 18 - NARROW.high : 0;

  const { read, onRead, said, plot } = useReading(view, { order: named, keys: "down" });
  const reads = read ? eventsOf(view, read)[0]!.key : null;
  const light = lightOf(reads, active);
  /** What another line recedes to while one is read. */
  const pale = (key?: number) => (reads === null || reads === key ? 1 : PALE);
  // One without a chip of its own that is lit from outside is drawn once more, over all of them.
  const alone = [...chance, ...moved].find(
    (event) => event.key === active && !named.includes(event),
  );
  // The way to its count begins where it ends itself, not in the middle of all that are counted.
  const ways = alone
    ? rows.map((row) => (row.events.includes(alone) ? { ...row, ...fan.endOf(alone) } : row))
    : rows;

  const quiet = useMemo(
    () =>
      chance.map(({ id, key }) => (
        <path
          key={id}
          d={outlines.get(key)}
          {...line}
          strokeWidth={1}
          className={cn(usualInk, forcedStroke.quiet)}
        />
      )),
    [chance, outlines],
  );
  const within = others.find(({ key }) => key === active)?.key ?? null;
  const rest = useMemo(
    () => (
      <Others
        view={view}
        events={others}
        active={within}
        alone={rows.length === 0}
        className="mt-4"
      />
    ),
    [view, others, within, rows],
  );

  return (
    <figure
      data-slot="impact-fan"
      aria-label={label}
      className={cn(
        "@container/impact min-w-0 [--ink:var(--lf-text)] [--mark:var(--lf-text)]",
        className,
      )}
      {...figure}
    >
      <div className={cn("flex items-start justify-between gap-6", rows.length > 0 && "mb-6")}>
        <Summary view={view} summary={summary} />
        {moved.length > 1 && (
          <Total view={view} value={total} className="ms-auto hidden text-end impact-wide:block" />
        )}
      </div>
      {rows.length > 0 && (
        <div
          {...plot}
          role="group"
          aria-roledescription={view.messages.charts.chart}
          aria-label={still ? label : `${label}. ${words.hint}`}
          tabIndex={still ? undefined : 0}
          data-slot="impact-plot"
          className={cn(
            "grid touch-pan-y grid-cols-[minmax(0,1fr)_1.25rem_1.5rem] rounded-xs pt-(--over-narrow) pb-(--under-narrow) select-none",
            "impact-wide:grid-cols-[minmax(0,1fr)_1.75rem_var(--rows)] impact-wide:pt-(--over-wide) impact-wide:pb-(--under-wide)",
            "focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent",
          )}
          style={
            {
              "--rows": `${columns.width}px`,
              "--over-wide": `${wide.over}px`,
              "--under-wide": `${wide.under}px`,
              "--over-narrow": `${narrow.over}px`,
              "--under-narrow": `${narrow.under}px`,
              "--high-wide": `${wide.high}px`,
            } as CSSProperties
          }
        >
          <div
            aria-hidden
            className="relative h-(--high) impact-wide:h-(--high-wide)"
            style={{ "--high": `${narrow.high}px` } as CSSProperties}
          >
            <div className={cn("absolute inset-0", drawIn && "chart-draw")}>
              <svg {...drawing} data-slot="impact-drawing">
                {/* From where the days of a line end to its row; it passes behind the ground. That of
                    the usual begins at the start. */}
                {ways.map((row) => (
                  <path
                    key={row.id}
                    d={`M${placeOf(row.x)},${placeOf(row.y)}H${placeOf(1)}`}
                    {...line}
                    strokeWidth={1}
                    {...wayOf(row, reads, active)}
                  />
                ))}
                <g className={fade} style={{ opacity: pale() }}>
                  <path
                    d={fan.ground}
                    data-slot="impact-chance"
                    className={cn("fill-chance", forcedBetween.quiet)}
                  />
                  {quiet}
                </g>
                {/* The largest lie on the others. */}
                {moved.toReversed().map((event) => {
                  const own = named.includes(event);
                  return (
                    <path
                      key={event.id}
                      d={outlines.get(event.key)}
                      {...line}
                      strokeWidth={own ? 2 : 1}
                      strokeDasharray={event.own.incomplete ? dotted(own ? 2 : 1) : undefined}
                      className={cn(fade, forcedStroke.text)}
                      style={{
                        stroke: usualPaint(directionOf(event.amount), better, colors).ink,
                        opacity: Math.min(own ? 1 : 0.6, pale(event.key)),
                      }}
                    />
                  );
                })}
                {alone && (
                  <path
                    d={outlines.get(alone.key)}
                    {...line}
                    strokeWidth={2}
                    strokeDasharray={alone.own.incomplete ? dotted(2) : undefined}
                    data-slot="impact-lit"
                    className={cn("stroke-accent", fade, forcedPicked.stroke)}
                    style={{ opacity: pale(alone.key) }}
                  />
                )}
                {/* A line is thin: what reaches it is wider. */}
                {named.toReversed().map(({ id, key }) => (
                  <path
                    key={id}
                    d={outlines.get(key)}
                    {...line}
                    strokeWidth={14}
                    stroke="transparent"
                    pointerEvents="stroke"
                    data-event={key}
                  />
                ))}
              </svg>
            </div>
            {word && (
              <span
                data-slot="impact-usual"
                className={cn(
                  "absolute end-0 text-xs leading-none text-fg-muted impact-wide:hidden",
                  word === "over" ? "-translate-y-full pb-1.5" : "pt-1.5",
                )}
                style={{ top: pct(fan.at(0)) }}
              >
                {words.usual}
              </span>
            )}
          </div>
          <Ties {...{ ways, drawIn, reads, active }} places={narrow} width={NARROW.tie} />
          <Ties {...{ ways, drawIn, reads, active }} places={wide} width={WIDE.tie} wide />
          {/* Without words the chips are for the eye and the pointer: the list has all of them. A row
              is moved by its margin: a `translate` would be a layer, and hold the targets in it. */}
          <div aria-hidden className="touch-row relative impact-wide:hidden">
            {rows.map((row, at) =>
              row.kind === "usual" ? null : (
                <div
                  key={row.id}
                  data-event={row.kind === "event" ? row.events[0]!.key : undefined}
                  className="absolute inset-x-0 -mt-3 flex h-6"
                  style={placeIn(narrow, row, at)}
                >
                  {row.kind === "event" ? (
                    <>
                      <Chip view={view} event={row.events[0]!} {...light(row.events[0]!.key)} />
                      {reads === row.events[0]!.key && (
                        <Shown>
                          <Sheet
                            view={view}
                            events={row.events}
                            wraps
                            title={view.daysOf(row.events[0]!)}
                          />
                        </Shown>
                      )}
                    </>
                  ) : (
                    <CountRow view={view} row={row} active={activeIn(row, active)} mute />
                  )}
                </div>
              ),
            )}
          </div>
          <ul
            className="relative hidden impact-wide:block"
            style={{ "--columns": columns.template } as CSSProperties}
          >
            {rows.map((row, at) => (
              <li
                key={row.id}
                data-slot="impact-row"
                data-event={row.kind === "event" ? row.events[0]!.key : undefined}
                className={cn(
                  "absolute inset-x-0 grid -translate-y-1/2 items-center gap-x-2 text-sm leading-[18px] whitespace-nowrap",
                  row.kind === "event" ? "grid-cols-(--columns)" : "grid-cols-[auto_1fr]",
                )}
                style={placeIn(wide, row, at)}
              >
                {row.kind === "event" ? (
                  <EventRow
                    view={view}
                    event={row.events[0]!}
                    name={names[at]!}
                    shown={reads === row.events[0]!.key}
                    {...light(row.events[0]!.key)}
                  />
                ) : row.kind === "usual" ? (
                  <span className="text-xs text-fg-muted">{words.usual}</span>
                ) : (
                  <CountRow view={view} row={row} active={activeIn(row, active)} />
                )}
              </li>
            ))}
          </ul>
          <Marks
            days={fan.days}
            start={words.start}
            write={words.after[clock.interval]}
            // Clear of a word that stands under the drawing's end.
            aside={Math.max(0, Math.ceil(wordEnd))}
          />
        </div>
      )}
      {!still && (
        <MovedList
          {...{ view, light, onRead, total }}
          events={listed}
          className="mt-5 impact-wide:hidden"
        />
      )}
      {chance.length > 0 && (
        <div
          className={cn(
            "flex items-center gap-2.5 border-b border-hairline py-2 text-sm impact-wide:hidden",
            moved.length !== 1 && "border-t",
            still && "mt-5",
          )}
        >
          <CountRow
            view={view}
            row={rows.find(({ kind }) => kind === "chance")!}
            active={chance.some(({ key }) => key === active) ? active : null}
          />
        </div>
      )}
      {rest}
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </figure>
  );
}

const PALE = 0.35;
const fade = "transition-opacity spring-settle";

/** The key of the event lit from outside, where it is one of a row's. */
const activeIn = ({ events }: Row, active: number | null) =>
  events.some(({ key }) => key === active) ? active : null;

/** How the way from a line to its row is drawn: with its line, in Indigo to the one lit from outside. */
const wayOf = (row: Row, reads: number | null, active: number | null) => {
  const lit = activeIn(row, active) !== null;
  return {
    className: cn(
      lit ? "stroke-accent" : usualInk,
      fade,
      lit ? forcedPicked.stroke : forcedStroke.quiet,
    ),
    style: {
      opacity: reads === null || (row.kind === "event" && row.events[0]!.key === reads) ? 1 : PALE,
    },
  };
};

/** A row's middle, and how far what is said of it stands over that: past the end of its line. */
const placeIn = ({ high, tops }: Places, { y }: Row, at: number) =>
  ({
    top: `${fixed(tops[at]!)}px`,
    "--lift": `${fixed(8 + Math.max(0, tops[at]! - y * high))}px`,
  }) as CSSProperties;

/** The columns of a row: the chip, the amount, over how long it came, and its name with its day. */
function columnsOf(view: View, named: readonly PlacedEvent[]) {
  const most = (of: (event: PlacedEvent) => number) =>
    named.reduce((least, event) => Math.max(least, of(event)), 0);
  const amount = most(
    (event) =>
      textWidth(view.openOf(event), TEXT) + amountWidth(view, event.amount, { column: true }),
  );
  // What it was stands a little apart from its figures.
  const within = most((event) => textWidth(withinOf(view, event), TEXT)) + 6;
  const name = Math.min(
    NAME.most,
    Math.max(
      NAME.least,
      most((event) => textWidth(`${view.shortOf(event)} ${view.dayOf(event)}`, TEXT) + 12),
      // A count's words run over all of them.
      textWidth(view.messages.timeline.chance, TEXT) - amount - within,
    ),
  );
  return {
    name,
    width: 24 + amount + within + name + 3 * 8,
    template: `1.5rem ${amount}px ${within}px minmax(0, 1fr)`,
  };
}

const withinOf = ({ words, impact }: View, { sums }: PlacedEvent) =>
  words.within[impact.clock.interval](sums.length - 1);

/** The end of a line in words: what it brought, in how long, what it was and when. */
function EventRow({
  view,
  event,
  name,
  shown,
  ...light
}: {
  view: View;
  event: PlacedEvent;
  /** Its name as it has the room for it. */
  name: string;
  /** It is read: its whole name is said, where another one stands here. */
  shown: boolean;
} & ReturnType<ReturnType<typeof lightOf>>) {
  return (
    <>
      <Chip view={view} event={event} {...light} />
      {shown && name !== view.nameOf(event) && (
        <Shown>
          <Readout title={view.nameOf(event)} wraps />
        </Shown>
      )}
      <span className="text-end">
        <SoFar view={view} event={event} />
        <Amount view={view} value={event.amount} className="tabular-nums" />
      </span>
      <span className="text-fg-muted">{withinOf(view, event)}</span>
      <span className="line-clamp-2 text-pretty wrap-anywhere whitespace-normal">
        <Name view={view} event={event} as={name} tabIndex={-1} current={light.current} />{" "}
        <span className="ms-1 whitespace-nowrap text-fg-muted">{view.dayOf(event)}</span>
      </span>
    </>
  );
}

/** What is said of the one that is read: beside its chip, over the end of its line, within the drawing. */
const Shown = ({ children }: { children: ReactNode }) => (
  <span
    aria-hidden
    data-shown
    className={cn(
      "pointer-events-none absolute end-full bottom-1/2 z-10 me-3 mb-(--lift) w-max wrap-anywhere whitespace-normal",
      "[--readout-before:-2.25rem] impact-wide:[--readout-before:calc(-0.75rem-var(--rows))]",
      pointerFade,
    )}
  >
    {children}
  </span>
);

/** A count of those that share the end of a line: it opens each of them. */
const CountRow = memo(function CountRow({
  view,
  row: { kind, events },
  active,
  mute = false,
}: {
  view: View;
  row: Row;
  active: number | null;
  /** Without its words, and only for the pointer: they stand in the list. */
  mute?: boolean;
}) {
  const { words, messages, masked, write } = view;
  const sheet = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLButtonElement>(null);
  // The first is the largest. Of rises and falls together it would say nothing.
  const alike = events.every(({ amount }) => amount < 0 === events[0]!.amount < 0);
  const said =
    kind === "chance"
      ? messages.timeline.chance
      : words.more(masked || !alike ? undefined : write(events[0]!.amount));
  const label = `${events.length} ${said}`;
  return (
    <>
      <Popover>
        <PopoverTrigger
          ref={count}
          aria-label={label}
          tabIndex={mute ? -1 : undefined}
          data-slot="impact-count"
          className="group touch-target relative flex rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Count count={events.length} lit={active !== null} />
        </PopoverTrigger>
        {/* Not the box that scrolls in it: a long list would open scrolled down to its first key. */}
        <PopoverContent
          ref={sheet}
          initialFocus={sheet}
          // One that is not there for assistive tech must not get the focus: its drawing does.
          finalFocus={
            mute ? () => count.current!.closest<HTMLElement>('[role="group"]')! : undefined
          }
          align="start"
          className="w-88 gap-0 p-0"
        >
          <ScrollFade
            focusable
            className="flex max-h-[min(26rem,var(--available-height))] flex-col gap-2 rounded-[inherit] px-4 py-3.5"
          >
            <PopoverTitle>{label}</PopoverTitle>
            {kind === "chance" ? (
              <KindList view={view} events={events} active={active} />
            ) : (
              <MovedList
                view={view}
                events={events}
                light={lightOf(null, active)}
                className="-my-2 border-t-0"
              />
            )}
          </ScrollFade>
        </PopoverContent>
      </Popover>
      {!mute && (
        <span aria-hidden className="text-fg-muted">
          {said}
        </span>
      )}
    </>
  );
});

/** From the edge of the drawing to the rows, bent where a row had to give way. */
function Ties({
  ways,
  places: { high, tops },
  width,
  wide = false,
  drawIn,
  reads,
  active,
}: {
  /** The rows, each with where the way to it begins. */
  ways: readonly Row[];
  places: Places;
  width: number;
  wide?: boolean;
  drawIn: boolean;
  reads: number | null;
  active: number | null;
}) {
  return (
    <svg
      aria-hidden
      width={width}
      height={high}
      className={cn(
        "overflow-visible",
        drawIn && "chart-mark-fade",
        wide ? "hidden impact-wide:block" : "impact-wide:hidden",
      )}
      // Once the lines have come to them.
      style={{ "--arrive": `${arrival(1)}ms` } as CSSProperties}
    >
      {ways.map((row, at) => {
        // The line of the usual ends with the drawing, and its name stands after it.
        if (row.kind === "usual") return null;
        const [from, to] = [fixed(row.y * high), fixed(tops[at]!)];
        return (
          <path
            key={row.id}
            d={`M0,${from}C${width / 2},${from} ${width / 2},${to} ${width},${to}`}
            fill="none"
            {...wayOf(row, reads, active)}
          />
        );
      })}
    </svg>
  );
}

/** From which width on a mark may be shown: the next of these after the one it needs. */
const SHOWN = {
  0: "",
  180: "@max-[180px]:hidden",
  240: "@max-[240px]:hidden",
  260: "@max-[260px]:hidden",
  300: "@max-[300px]:hidden",
  360: "@max-[360px]:hidden",
  420: "@max-[420px]:hidden",
  500: "@max-[500px]:hidden",
  600: "@max-[600px]:hidden",
} as const;

/** The days after the start they all share, each under its own place where it is clear of the others. */
function Marks({
  days,
  start,
  write,
  aside,
}: {
  days: number;
  start: string;
  write: (count: number) => string;
  /** How much further down they stand where the rows have no words, in px. */
  aside: number;
}) {
  return (
    <div
      aria-hidden
      className="@container relative col-start-1 mt-(--aside) h-3 text-xs leading-none text-fg-muted impact-wide:mt-3"
      style={{ "--aside": `${12 + aside}px` } as CSSProperties}
    >
      <span className="absolute start-0">{start}</span>
      {clearMarks(days, start, write).map(({ day, from }) => {
        const shown = Object.entries(SHOWN).find(([width]) => Number(width) >= from);
        return (
          shown && (
            <span
              key={day}
              className={cn(
                "absolute whitespace-nowrap",
                day === days ? "end-0" : "-translate-x-1/2",
                shown[1],
              )}
              style={day === days ? undefined : { left: pct(day / days) }}
            >
              {write(day)}
            </span>
          )
        );
      })}
    </div>
  );
}
