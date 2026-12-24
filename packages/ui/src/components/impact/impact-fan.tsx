"use client";

import { type CSSProperties, type ReactNode, useMemo, useRef, useState } from "react";

import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/popover/popover";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { forcedBetween, forcedPicked, forcedStroke } from "@/internal/chart/forced-colors";
import { pointerFade } from "@/internal/chart/group";
import { arrival } from "@/internal/chart/mark-chip";
import { textWidth } from "@/internal/chart/mark-names";
import { SIZE } from "@/internal/chart/path";
import { usualPaint } from "@/internal/chart/usual";
import { dotted, usualInk } from "@/internal/chart/usual-marks";
import { cn } from "@/lib/cn";

import { type Fan, fanOf, marksOf, spread } from "./fan-shape";
import { directionOf, type PlacedEvent } from "./impact";
import { countFace, isLit, Others } from "./impact-others";
import {
  Amount,
  amountWidth,
  Chip,
  type ImpactProps,
  KindList,
  MovedList,
  Name,
  SoFar,
  Summary,
  Total,
  useImpact,
  type View,
  WholeName,
} from "./impact-parts";

export type ImpactFanProps = ImpactProps;

/** The most lines that end in a name: the others that moved it share one under them. */
const NAMED = 9;
/** The measures of the drawing in px, with names at the ends of its lines and without. */
const WIDE = { high: 360, row: 34, tie: 28 } as const;
const NARROW = { high: 260, row: 27, tie: 20 } as const;
/** Where nothing left the ground of chance. */
const STILL = 150;
/** How much of a row its name may take, in px. */
const NAME = { most: 280, least: 168 } as const;

/** What stands at the ends of the lines: an event, or a count of those that share a place. */
type Row = Told | Counted | Usual;
type End = { id: string; amount: number; days: number };
type Told = End & { kind: "event"; event: PlacedEvent };
/** The line of the usual, which only needs its name where no ground of chance lies around it. */
type Usual = End & { kind: "usual" };
type Counted = End & { kind: "more" | "chance"; events: readonly PlacedEvent[] };

/** The rows of one width in their places, and the room they take beyond the drawing. */
type Rows = { high: number; tops: ReadonlyMap<string, number>; over: number; under: number };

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
export function ImpactFan({
  data,
  events,
  label,
  interval,
  format,
  better,
  colors,
  summary,
  onEventClick,
  active,
  masked,
  drawIn = true,
  locale,
  timeZone,
  className,
  ...props
}: ImpactFanProps) {
  const view = useImpact({
    ...{ data, events, interval, format, better, colors, onEventClick, active, masked },
    ...{ locale, timeZone },
  });
  const { impact, words } = view;
  const { total, clock } = impact;
  const [reached, onRead] = useState<number | null>(null);
  // With other events that one may be gone: then none is read.
  const read = impact.moved.some(({ key }) => key === reached) ? reached : null;

  const { moved, chance, fan, rows } = useMemo(() => {
    const largest = impact.moved.toSorted((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    const quiet = impact.others.filter(
      ({ result, sums }) => result === "chance" && sums.length > 1,
    );
    const drawn = fanOf(largest, quiet);
    return {
      ...{ moved: largest, chance: quiet, fan: drawn },
      rows: rowsOf(largest, quiet, drawn),
    };
  }, [impact]);
  const still = moved.length === 0;
  const wide = placed(
    rows,
    fan,
    WIDE,
    still ? STILL : Math.min(WIDE.high, 180 + moved.length * 40),
  );
  const narrow = placed(rows, fan, NARROW, still ? STILL : NARROW.high);
  const named = new Set(rows.flatMap((row) => (row.kind === "event" ? row.event.key : [])));
  const columns = columnsOf(view, rows);
  // The largest lie on the others.
  const drawn = moved.toReversed();
  const counted = rows.find((row): row is Counted => row.kind === "chance");
  const usual = rows.some(({ kind }) => kind === "usual");
  // On a phone the usual has its name in the drawing: over its line, where nothing ends just above it.
  const over = moved.every(
    ({ amount }) => amount <= 0 || (fan.at(0) - fan.at(amount)) * NARROW.high > 20,
  );
  const others = impact.others.filter((event) => !chance.includes(event));

  return (
    <figure
      data-slot="impact-fan"
      aria-label={label}
      className={cn(
        "@container/impact min-w-0 [--ink:var(--lf-text)] [--mark:var(--lf-text)]",
        className,
      )}
      {...props}
    >
      <div className={cn("flex items-start justify-between gap-6", rows.length > 0 && "mb-6")}>
        <Summary view={view} summary={summary} />
        {moved.length > 1 && (
          <Total
            view={view}
            value={total}
            className="ms-auto hidden text-end @min-[760px]/impact:block"
          />
        )}
      </div>
      {rows.length > 0 && (
        <div
          data-slot="impact-plot"
          className="grid grid-cols-[minmax(0,1fr)_1.25rem_1.5rem] pt-(--over-narrow) @min-[760px]/impact:grid-cols-[minmax(0,1fr)_1.75rem_var(--rows)] @min-[760px]/impact:pt-(--over-wide)"
          style={
            {
              "--rows": `${columns.width}px`,
              "--over-wide": `${wide.over}px`,
              "--over-narrow": `${narrow.over}px`,
              "--high-wide": `${wide.high}px`,
              "--high-narrow": `${narrow.high}px`,
            } as CSSProperties
          }
        >
          <div
            aria-hidden
            className="relative h-(--high-narrow) @min-[760px]/impact:h-(--high-wide)"
          >
            <div className={cn("absolute inset-0", drawIn && "chart-draw")}>
              <svg
                data-slot="impact-drawing"
                viewBox={`0 0 ${SIZE} ${SIZE}`}
                preserveAspectRatio="none"
                className="absolute inset-0 size-full overflow-visible"
              >
                {/* From where the days of a line end to its row; it passes behind the ground. That of
                    the usual begins at the start. */}
                {rows.map((row) => (
                  <path
                    key={row.id}
                    d={`M${(row.days / fan.days) * SIZE},${fan.at(row.amount) * SIZE}H${SIZE}`}
                    {...line}
                    className={hairline}
                    style={{ opacity: paleOf(row, read) }}
                  />
                ))}
                <path
                  d={fan.ground}
                  data-slot="impact-chance"
                  className={cn("fill-chance", forcedBetween.quiet)}
                />
                {/* The one lit from outside lies on the others. */}
                {chance
                  .toSorted((a, b) => Number(a.key === view.active) - Number(b.key === view.active))
                  .map((event) => {
                    const chosen = event.key === view.active;
                    return (
                      <path
                        key={event.key}
                        d={fan.lineOf(event)}
                        {...line}
                        strokeWidth={chosen ? 2 : 1}
                        className={
                          chosen
                            ? cn("stroke-accent", forcedPicked.stroke)
                            : cn(usualInk, forcedStroke.quiet)
                        }
                      />
                    );
                  })}
                {drawn.map((event) => {
                  const own = named.has(event.key) || event.key === view.active;
                  return (
                    <path
                      key={event.key}
                      d={fan.lineOf(event)}
                      {...line}
                      strokeWidth={own ? 2 : 1}
                      strokeDasharray={event.own.incomplete ? dotted(own ? 2 : 1) : undefined}
                      className={cn("transition-opacity spring-settle", forcedStroke.text)}
                      style={{
                        stroke: usualPaint(directionOf(event.amount), better, colors).ink,
                        opacity: read === event.key ? 1 : read !== null ? PALE : own ? 1 : 0.6,
                      }}
                    />
                  );
                })}
                {/* A line is thin: what reaches it is wider. */}
                {drawn.map(
                  ({ key, sums }) =>
                    named.has(key) && (
                      <path
                        key={key}
                        d={fan.lineOf({ sums })}
                        {...line}
                        strokeWidth={14}
                        stroke="transparent"
                        pointerEvents="stroke"
                        onPointerEnter={() => onRead(key)}
                        onPointerLeave={() => onRead(null)}
                      />
                    ),
                )}
              </svg>
            </div>
            {usual && (
              <span
                className={cn(
                  "absolute end-0 text-xs leading-none text-fg-muted @min-[760px]/impact:hidden",
                  over ? "-translate-y-full pb-1.5" : "pt-1.5",
                )}
                style={{ top: `${fan.at(0) * 100}%` }}
              >
                {words.usual}
              </span>
            )}
          </div>
          <Ties
            {...{ rows, fan, place: narrow, read, drawIn }}
            width={NARROW.tie}
            className="@min-[760px]/impact:hidden"
          />
          <Ties
            {...{ rows, fan, place: wide, read, drawIn }}
            width={WIDE.tie}
            className="hidden @min-[760px]/impact:block"
          />
          <ul className="relative" style={{ "--columns": columns.template } as CSSProperties}>
            {rows.map((row) => (
              <li
                key={row.id}
                data-slot="impact-row"
                className="absolute inset-x-0 top-(--top-narrow) grid -translate-y-1/2 items-center gap-x-2 text-sm leading-[18px] whitespace-nowrap @min-[760px]/impact:top-(--top-wide) @min-[760px]/impact:grid-cols-(--columns)"
                style={
                  {
                    "--top-wide": `${wide.tops.get(row.id)}px`,
                    "--top-narrow": `${narrow.tops.get(row.id)}px`,
                    // From its middle up past the end of its line.
                    "--lift": `${8 + Math.max(0, wide.tops.get(row.id)! - fan.at(row.amount) * wide.high)}px`,
                    ...(row.kind !== "event" && { "--columns": "auto 1fr" }),
                  } as CSSProperties
                }
                {...(row.kind === "event" && {
                  onPointerEnter: () => onRead(row.event.key),
                  onPointerLeave: () => onRead(null),
                  onFocus: () => onRead(row.event.key),
                  onBlur: () => onRead(null),
                })}
              >
                {row.kind === "event" ? (
                  <EventRow view={view} event={row.event} read={read} />
                ) : row.kind === "usual" ? (
                  <span className="hidden text-xs text-fg-muted @min-[760px]/impact:block">
                    {words.usual}
                  </span>
                ) : (
                  <CountRow view={view} row={row} />
                )}
              </li>
            ))}
          </ul>
          <Marks days={fan.days} words={words.after[clock.interval]} start={words.start} />
          <div
            aria-hidden
            className="col-span-full h-(--under) @min-[760px]/impact:h-(--under-wide)"
            style={
              { "--under": `${narrow.under}px`, "--under-wide": `${wide.under}px` } as CSSProperties
            }
          />
        </div>
      )}
      {!still && (
        <MovedList
          view={view}
          events={moved.toSorted((a, b) => b.amount - a.amount)}
          read={read ?? undefined}
          onRead={onRead}
          total={total}
          className="mt-5 @min-[760px]/impact:hidden"
        />
      )}
      {counted && (
        <div
          className={cn(
            "flex items-center gap-2.5 border-b border-hairline py-2 text-sm @min-[760px]/impact:hidden",
            moved.length !== 1 && "border-t",
            still && "mt-5",
          )}
        >
          <CountRow view={view} row={counted} inline />
        </div>
      )}
      <Others
        view={view}
        events={others}
        alone={events.length === others.length}
        className="mt-4"
      />
    </figure>
  );
}

const line = {
  fill: "none",
  strokeWidth: 1,
  strokeLinejoin: "round",
  strokeLinecap: "round",
  vectorEffect: "non-scaling-stroke",
} as const;
const hairline = cn("stroke-line transition-opacity spring-settle", forcedStroke.quiet);

/** What another line recedes to while one is read, with the way to its row. */
const PALE = 0.35;
const paleOf = (row: Row, read: number | null) =>
  read !== null && row.kind === "event" && row.event.key !== read ? PALE : 1;

/** What stands at the ends of the lines, from the one that brought the most down. */
function rowsOf(
  moved: readonly PlacedEvent[],
  chance: readonly PlacedEvent[],
  { days }: Fan,
): Row[] {
  const rest = moved.slice(NAMED);
  const mean = rest.reduce((sum, { amount }) => sum + amount, 0) / Math.max(1, rest.length);
  const longest = Math.max(0, ...rest.map(({ sums }) => sums.length - 1));
  const rows: Row[] = [
    ...moved.slice(0, NAMED).map((event): Row => ({
      ...{ id: String(event.key), kind: "event", event },
      ...{ amount: event.amount, days: event.sums.length - 1 },
    })),
    ...(rest.length > 0
      ? [{ id: "more", kind: "more", events: rest, amount: mean, days: longest } as const]
      : []),
    ...(chance.length > 0
      ? [{ id: "chance", kind: "chance", events: chance, amount: 0, days } as const]
      : moved.length > 0
        ? [{ id: "usual", kind: "usual", amount: 0, days: 0 } as const]
        : []),
  ];
  return rows.toSorted((a, b) => b.amount - a.amount);
}

/** The rows beside a drawing `high` px high, each as near the end of its line as the others allow. */
function placed(rows: readonly Row[], fan: Fan, { row }: { row: number }, high: number): Rows {
  const tops = spread(
    rows.map(({ amount }) => fan.at(amount) * high),
    row,
  );
  return {
    ...{ high, tops: new Map(rows.map(({ id }, at) => [id, tops[at]!])) },
    over: Math.max(0, Math.ceil(14 - (tops[0] ?? 14))),
    // Under the drawing stand its days already.
    under: Math.max(0, Math.ceil((tops.at(-1) ?? 0) + 14 - high - 24)),
  };
}

/** The columns of a row: the chip, the amount, over how long it came, and its name with the rest. */
function columnsOf(view: View, rows: readonly Row[]) {
  const own = rows.flatMap((row) => (row.kind === "event" ? row.event : []));
  const most = (of: (event: PlacedEvent) => number) => Math.ceil(Math.max(0, ...own.map(of)));
  // Its figures are as wide as each other, which is a little more than the text's own.
  const amount = most(
    (event) => amountWidth(view, event.amount) * 1.02 + textWidth(view.openOf(event)) + 2,
  );
  const within = most((event) => textWidth(withinOf(view, event)) + 2);
  const name = Math.min(
    NAME.most,
    Math.max(
      NAME.least,
      most((event) => textWidth(`${view.shortOf(event)}  ${view.dayOf(event)}`) + 8),
      most(() => textWidth(view.words.chance(99)) - amount - within) || 0,
    ),
  );
  return {
    width: 24 + amount + within + name + 3 * 8,
    template: `1.5rem ${amount}px ${within}px minmax(0, 1fr)`,
  };
}

const withinOf = ({ words, impact }: View, { sums }: PlacedEvent) =>
  words.within[impact.clock.interval](sums.length - 1);

/** The end of a line in words: what it brought, in how long, what it was and when. */
function EventRow({ view, event, read }: { view: View; event: PlacedEvent; read: number | null }) {
  // Its whole name, where a shorter one stands there.
  const cut = view.shortOf(event) !== view.nameOf(event);
  return (
    <>
      <Chip view={view} event={event} lit={(read ?? view.active) === event.key} />
      {cut && read === event.key && (
        <span
          aria-hidden
          data-shown
          className={cn(
            // Beside its chip, over the end of its line: every row stays to be read.
            "pointer-events-none absolute end-full bottom-1/2 z-10 me-1 mb-(--lift) hidden w-max @min-[760px]/impact:block",
            pointerFade,
          )}
        >
          <WholeName view={view} event={event} />
        </span>
      )}
      <span className="hidden text-end @min-[760px]/impact:block">
        <SoFar view={view} event={event} />
        <Amount view={view} value={event.amount} className="tabular-nums" />
      </span>
      <span className="hidden text-fg-muted @min-[760px]/impact:block">
        {withinOf(view, event)}
      </span>
      <span className="hidden text-pretty whitespace-normal @min-[760px]/impact:block">
        <Name view={view} event={event} short />{" "}
        <span className="ms-1 whitespace-nowrap text-fg-muted">{view.dayOf(event)}</span>
      </span>
    </>
  );
}

/** A count of those that share the end of a line: it opens each of them. */
function CountRow({
  view,
  row,
  inline = false,
}: {
  view: View;
  row: Counted;
  /** In a list under the drawing, with its words at every width. */
  inline?: boolean;
}) {
  const { words, messages, masked, write } = view;
  const { events } = row;
  const largest = events[0]!.amount;
  const said =
    row.kind === "chance"
      ? messages.timeline.chance
      : words.more(masked ? undefined : write(largest));
  return (
    <>
      <CountPopover
        count={events.length}
        lit={isLit(view, events)}
        label={`${events.length} ${said}`}
      >
        {row.kind === "chance" ? (
          <KindList view={view} events={events} />
        ) : (
          <MovedList view={view} events={events} className="-my-2 border-t-0" />
        )}
      </CountPopover>
      <span
        aria-hidden
        className={cn("text-fg-muted", !inline && "hidden @min-[760px]/impact:block")}
      >
        {said}
      </span>
    </>
  );
}

function CountPopover({
  count,
  lit,
  label,
  children,
}: {
  count: number;
  lit: true | undefined;
  label: string;
  children: ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  return (
    <Popover>
      <PopoverTrigger
        aria-label={label}
        data-slot="impact-count"
        data-lit={lit}
        className={cn(
          countFace,
          "touch-target hover:depth-raised-hover hover:text-fg hover:spring-snap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:spring-snap motion-safe:active:scale-94",
          "data-popup-open:bg-pressed data-popup-open:depth-pressed data-popup-open:text-fg",
        )}
      >
        {count}
      </PopoverTrigger>
      {/* Not the box that scrolls in it, whose outline would fade with its content. */}
      <PopoverContent ref={sheet} initialFocus={sheet} align="start" className="w-88 gap-0 p-0">
        <ScrollFade
          focusable
          className="flex max-h-[min(26rem,var(--available-height))] flex-col gap-2 rounded-[inherit] px-4 py-3.5"
        >
          <PopoverTitle>{label}</PopoverTitle>
          {children}
        </ScrollFade>
      </PopoverContent>
    </Popover>
  );
}

/** From the edge of the drawing to the rows, bent where a row had to give way. */
function Ties({
  rows,
  fan,
  place: { high, tops },
  width,
  read,
  drawIn,
  className,
}: {
  rows: readonly Row[];
  fan: Fan;
  place: Rows;
  width: number;
  read: number | null;
  drawIn: boolean;
  className: string;
}) {
  return (
    <svg
      aria-hidden
      width={width}
      height={high}
      className={cn("overflow-visible", drawIn && "chart-mark-fade", className)}
      // Once the lines have come to them.
      style={{ "--arrive": `${arrival(1)}ms` } as CSSProperties}
    >
      {rows.map((row) => {
        const { id, amount, kind } = row;
        // The line of the usual ends with the drawing, and its name stands after it.
        if (kind === "usual") return null;
        const [from, to] = [fan.at(amount) * high, tops.get(id)!];
        return (
          <path
            key={id}
            d={`M0,${from}C${width / 2},${from} ${width / 2},${to} ${width},${to}`}
            fill="none"
            className={hairline}
            style={{ opacity: paleOf(row, read) }}
          />
        );
      })}
    </svg>
  );
}

/** The days after the start they all share, each under its own place. */
function Marks({
  days,
  start,
  words,
}: {
  days: number;
  start: string;
  words: (count: number) => string;
}) {
  const marks = marksOf(days);
  return (
    <div aria-hidden className="relative col-start-1 mt-3 h-3 text-xs leading-none text-fg-muted">
      <span className="absolute start-0">{start}</span>
      {marks.map((day) => (
        <span
          key={day}
          className={cn(
            "absolute whitespace-nowrap",
            day === days ? "end-0" : "-translate-x-1/2",
            // On a phone there is room for the one half way.
            day * 2 !== days && day !== days && "@max-[640px]/impact:hidden",
          )}
          style={day === days ? undefined : { left: `${(day / days) * 100}%` }}
        >
          {words(day)}
        </span>
      ))}
    </div>
  );
}
