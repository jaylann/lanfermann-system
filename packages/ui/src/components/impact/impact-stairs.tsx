"use client";

import { type CSSProperties, memo, type PointerEvent, useMemo } from "react";

import { TimeLabels } from "@/components/time-series-chart/time-labels";
import { clearTicks } from "@/internal/chart/clear-ticks";
import {
  forcedBetween,
  forcedBox,
  forcedHairline,
  forcedPicked,
  forcedRule,
  forcedStroke,
} from "@/internal/chart/forced-colors";
import { pointerFade } from "@/internal/chart/group";
import { lane, laneAt } from "@/internal/chart/lane";
import { arrival } from "@/internal/chart/mark-chip";
import { layNotches, type Notch } from "@/internal/chart/mark-notches";
import { pct } from "@/internal/chart/row-axis";
import { tickLabel, timeTicks } from "@/internal/chart/time";
import { useLeaving } from "@/internal/chart/use-leaving";
import { usualPaint } from "@/internal/chart/usual";
import { dotted } from "@/internal/chart/usual-marks";
import { textWidth } from "@/internal/text-width";
import { cn } from "@/lib/cn";

import { directionOf, type PlacedEvent } from "./impact";
import { Folded, Others } from "./impact-others";
import {
  Amount,
  amountWidth,
  Chip,
  Count,
  drawing,
  type ImpactProps,
  lightOf,
  MovedList,
  Name,
  Sheet,
  SoFar,
  Some,
  Summary,
  TEXT,
  Total,
  useImpact,
  type View,
  WholeName,
} from "./impact-parts";
import { eventAt, eventsOf, type OnRead, type Reading, useReading } from "./impact-reading";
import {
  insetOf,
  layTiers,
  NAMED,
  PLOT,
  STAIR_TIERS,
  type StairPlaces,
  type StairRoom,
  sumTop,
  wideHeight,
} from "./stairs-labels";
import { levelsOf, stairs, type Step } from "./stairs-shape";

/** From which widths of the plot, in px, its marks of time show each level: it is never narrower. */
const TICKS_FROM = [280, 352, 576] as const;

export type ImpactStairsProps = ImpactProps;

const percentOf = (share: number) => Math.round(share * 1e5) / 1e3;
/** Where a line 1px wide begins that stands on a place of the plot: on a pixel of the screen. */
const pixel = (x: number, off = 0.5) => `round(${percentOf(x)}cqw - ${off}px, var(--chart-pixel))`;

/**
 * A year of a figure as a stair: level where all was as usual, a step where something moved it, as high
 * as what that brought. So it is seen what each brought, when it was, and what all of it came to; and
 * how many moved nothing, which is mostly the longer list. They have a notch each on the line of the
 * usual, and open under it. Where not every step has words beside it, a line under the stair says how
 * many have none and what they came to, and opens them.
 *
 * Use it for a year or a quarter of what was done against one figure. For the same events held against
 * each other from one start, and against chance, there is the `ImpactFan`; for the figure day by day a
 * `TimeSeriesChart` with `markers`.
 *
 * It judges nothing: `result` says which event moved the figure, by the rule the page has for that
 * everywhere. What an event brought it works out itself, so steps, amounts and their sum agree.
 */
export function ImpactStairs({
  label,
  summary,
  drawIn = true,
  className,
  ...props
}: ImpactStairsProps) {
  const { view, active, linked, figure } = useImpact(props);
  const { impact, words, language } = view;
  const { moved, others, sums, total, frame, clock } = impact;
  const flat = moved.length === 0;
  const wide = wideHeight(moved.length);
  const { level, hangs, dips, steps, treads } = useMemo(() => {
    const levels = levelsOf(sums);
    return { ...levels, ...stairs(frame.xs, levels.heights, moved, levels.level) };
  }, [sums, frame, moved]);

  const items = steps.map(({ key, start, x, handle, found, foot }, at) => ({
    ...{ key, start, x, handle, found, foot },
    ...{ amount: moved[at]!.amount, long: widthOf(view, moved[at]!) },
  }));
  // The places by what they are made of: a list written anew on every render has the same ones.
  const written = JSON.stringify([level, items]);
  const { places, room, bare } = useMemo(
    () => {
      const laid = layTiers(items, level);
      return { places: laid.places.map(markProps), room: laid.room, bare: bareOf(laid.places) };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [written],
  );
  /** What each event is drawn by: its step, and its places for every width with the levels of its line. */
  const marks = moved.map((event, at): Mark => {
    const step = steps[at]!;
    const { style, ...tiers } = places[at]!;
    const levels = { "--foot": pct(step.foot), "--found": pct(step.found) } as CSSProperties;
    // The drawing comes in from its start, and each with it once it is there.
    const arrive = drawIn ? ({ "--arrive": `${arrival(step.x)}ms` } as CSSProperties) : undefined;
    return { event, step, arrive, props: { ...tiers, style: { ...style, ...levels } } };
  });
  const notches = useMemo(() => {
    const days = [...new Set(others.flatMap(({ on }) => on ?? []))];
    return layNotches(
      days.map((index) => ({ index, markers: [], moments: [] })),
      [],
      [],
      frame.xs,
    );
  }, [others, frame]);
  const ticks = useMemo(
    // Its end is the first moment after it: the month that begins there is not in it.
    () =>
      clearTicks(
        timeTicks(frame.start, frame.end - 1, { ...clock, counts: [12, 6, 4] }),
        {
          at: frame.at,
          write: (tick) => tickLabel(tick, language, clock.zone),
          centred: true,
        },
        TICKS_FROM,
      ),
    [frame, clock, language],
  );

  const within = others.some(({ key }) => key === active) ? active : null;
  const rest = useMemo(
    () => <Others view={view} active={within} alone={flat} className="mt-4" />,
    [view, within, flat],
  );

  const { read, onRead, said, plot } = useReading(view, {
    order: moved,
    keys: "across",
    linked,
    markAt: marksAt,
  });
  const [first] = read ? eventsOf(view, read) : [];
  const light = lightOf(first?.key, active);
  // One that moved it: the other steps go back. A notch is read beside all of them.
  const lit = first?.result === "moved" ? first.key : undefined;
  const paint = (event: PlacedEvent) =>
    usualPaint(directionOf(event.amount), view.better, view.colors);
  return (
    <figure
      data-slot="impact-stairs"
      aria-label={label}
      className={cn(
        "@container/impact min-w-0 [--ink:var(--lf-text)] [--mark:var(--lf-text)]",
        className,
      )}
      {...figure}
    >
      <Summary view={view} summary={summary} className="mb-6" />
      <Room heights={room.over} />
      <div
        className={cn(
          "grid",
          !flat && "impact-wide:grid-cols-[minmax(0,1fr)_10.75rem]",
          // Or a chip at the very end would reach out over it, and a phone's page with it.
          insetOf(items) > 0 && "pr-3 impact-wide:pr-0",
        )}
      >
        <div
          {...plot}
          role="group"
          aria-roledescription={view.messages.charts.chart}
          aria-label={flat ? label : `${label}. ${words.hint}`}
          tabIndex={flat ? undefined : 0}
          data-slot="impact-plot"
          className="@container relative min-w-0 touch-pan-y rounded-xs select-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent"
        >
          <div
            className={cn("relative", flat ? "h-0" : "h-47.5 impact-wide:h-(--wide)")}
            style={{ "--wide": `${wide}px` } as CSSProperties}
          >
            <div className={cn("absolute inset-0", drawIn && "chart-draw")}>
              <svg {...drawing}>
                {marks.map(({ event, step }) => (
                  <path
                    key={event.id}
                    d={step.body}
                    data-event={event.key}
                    className={forcedBetween.text}
                    style={{ fill: paint(event).fill }}
                  />
                ))}
              </svg>
              {/* Over the wash in the steps, which would take half of it, and a box, so that it lies on
                  whole pixels. */}
              <div
                className={cn("absolute inset-x-0 h-px -translate-y-1/2 bg-line", forcedRule)}
                style={{ top: pct(level) }}
              />
              <svg {...drawing} data-slot="impact-drawing">
                <path
                  d={treads}
                  {...line}
                  strokeWidth={1}
                  className={cn("stroke-line", forcedStroke.quiet)}
                />
                {marks.map(({ event, step }) => (
                  <path
                    key={event.id}
                    d={step.line}
                    {...line}
                    strokeWidth={2}
                    data-event={event.key}
                    data-incomplete={event.own.incomplete || undefined}
                    // The caps of dots are half of each.
                    {...(event.own.incomplete && {
                      strokeDasharray: dotted(2),
                      strokeLinecap: "round",
                    })}
                    className={cn("transition-opacity spring-settle", forcedStroke.text)}
                    style={{
                      stroke: paint(event).ink,
                      opacity: lit !== undefined && lit !== event.key ? 0.45 : 1,
                    }}
                  />
                ))}
              </svg>
            </div>
            {marks.map(({ event, step, arrive, props: places }) => (
              <div
                key={event.id}
                aria-hidden
                {...places}
                className={cn("impact-mark", arrive && "chart-mark-fade")}
                style={{ ...places.style, ...arrive }}
              >
                <span
                  data-slot="impact-tie"
                  data-upright={step.start === step.x || undefined}
                  className={cn(
                    "absolute impact-tie w-px bg-fg-muted opacity-60",
                    forcedHairline.text,
                  )}
                  style={{ left: pixel(step.x) }}
                />
              </div>
            ))}
            {!flat && (
              <ol className="hidden impact-wide:contents">
                {marks.map(({ event, step, arrive, props: places }) => (
                  <li key={event.id} data-event={event.key} {...places} className="impact-mark">
                    <span
                      data-slot="impact-words"
                      className={cn(
                        "absolute top-(--y) flex impact-words flex-col text-sm leading-[18px] whitespace-nowrap",
                        arrive && "chart-mark-fade",
                      )}
                      style={{ left: pixel(step.x, 0), ...arrive }}
                    >
                      <Name
                        {...{ view, event }}
                        as={view.shortOf(event)}
                        tabIndex={-1}
                        current={active === event.key}
                      />
                      <span className="flex gap-2">
                        <span>
                          <SoFar view={view} event={event} />
                          <Amount view={view} value={event.amount} />
                        </span>
                        <span className="text-fg-muted">{view.daysOf(event)}</span>
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {marks.map(({ event, step, arrive, props: places }) => (
              <div key={event.id} data-event={event.key} {...places} className="impact-mark">
                <span
                  className="absolute top-(--y) [display:var(--chip,flex)] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: pixel(step.x, 0) }}
                >
                  <span className={cn("flex", arrive && "chart-mark-drop")} style={arrive}>
                    <Chip view={view} event={event} {...light(event.key)} />
                  </span>
                </span>
              </div>
            ))}
            <div
              aria-hidden
              className={lane}
              style={{ bottom: "auto", top: pct(level), height: 0 }}
            >
              {notches.map(({ tiers, notches: own }) => (
                <div
                  key={tiers[0]}
                  data-tiers={tiers.join(" ")}
                  className="chart-marks absolute inset-0"
                >
                  {own.map((notch) => (
                    <NotchMark
                      key={notch.days.join(" ")}
                      {...{ notch, hangs }}
                      lit={lit === undefined && first?.on != null && notch.days.includes(first.on)}
                      current={others.some(
                        ({ key, on }) => key === active && on !== null && notch.days.includes(on),
                      )}
                    />
                  ))}
                </div>
              ))}
            </div>
            <Sheets {...{ view, read, marks, level, hangs }} />
          </div>
          <div
            data-slot="impact-band"
            className={cn(
              // For what hangs under a stair that goes below the usual, or for the notches.
              dips ? "h-4" : others.length > 0 ? "h-3" : undefined,
            )}
          />
          <Room heights={room.under} />
        </div>
        {!flat && (
          <div
            data-slot="impact-side"
            className="relative hidden impact-wide:block"
            style={{ height: wide }}
          >
            {moved.length > 1 && (
              <Total
                view={view}
                value={total}
                room={PLOT.side - 16}
                className="absolute left-4"
                style={{ top: sumTop(steps.at(-1)!.foot * wide, level * wide) }}
              />
            )}
            <div
              className="absolute left-4 -translate-y-1/2 text-xs text-fg-muted"
              style={{ top: pct(level) }}
            >
              {words.usual}
            </div>
          </div>
        )}
        <div className="@container col-start-1 min-w-0">
          <TimeLabels
            ticks={ticks}
            start={frame.start}
            end={frame.end}
            locale={language}
            clock={clock}
            centred
            className="mt-2"
          />
        </div>
      </div>
      {!flat && (
        <MovedList
          view={view}
          events={moved}
          {...{ light, onRead }}
          total={total}
          className="mt-5 impact-wide:hidden"
        />
      )}
      <Bare {...{ view, moved, bare, active, light, onRead }} className="mt-4" />
      {rest}
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </figure>
  );
}

// A step leaves its tread level and meets the next one so: their ends are cut and never lie on another,
// which would show as a dot where one of them is paler.
const line = {
  fill: "none",
  strokeLinejoin: "round",
  vectorEffect: "non-scaling-stroke",
} as const;

/** How wide the words of an event are, in px: its name, over its amount and its days. */
function widthOf(view: View, event: PlacedEvent): number {
  return Math.ceil(
    Math.max(
      textWidth(view.shortOf(event), TEXT),
      textWidth(view.openOf(event), TEXT) +
        amountWidth(view, event.amount) +
        8 +
        textWidth(view.daysOf(event), TEXT),
    ) + 2,
  );
}

/** An event as it is drawn. */
type Mark = {
  event: PlacedEvent;
  step: Step;
  /** When the drawing is there, for one that draws itself in. */
  arrive?: CSSProperties;
  props: ReturnType<typeof markProps>;
};

/** The places of an event for every width, as `impact.css` reads them. */
function markProps({
  ys,
  lost = [],
  named = [],
  before = [],
}: Pick<StairPlaces, "ys"> & Partial<StairPlaces>) {
  const list = (tiers: readonly number[]) => (tiers.length > 0 ? tiers.join(" ") : undefined);
  return {
    ...{ "data-lost": list(lost), "data-named": list(named), "data-before": list(before) },
    style: Object.fromEntries(ys.map((y, tier) => [`--y-${tier}`, `${y}px`])) as CSSProperties,
  };
}

/** Which tiers of the figure are not among these. */
const without = (tiers: readonly number[]) =>
  STAIR_TIERS.flatMap((_, tier) => (tiers.includes(tier) ? [] : tier)).join(" ");

/** The steps without words, by their place, and the tiers it is these in: none where all have them. */
type BareSteps = { steps: readonly number[]; tiers: readonly number[] };

function bareOf(places: readonly StairPlaces[]): BareSteps[] {
  const found = new Map<string, { steps: number[]; tiers: number[] }>();
  for (let tier = NAMED; tier < STAIR_TIERS.length; tier++) {
    const steps = places.flatMap(({ named }, at) => (named.includes(tier) ? [] : at));
    const own = found.get(steps.join()) ?? { steps, tiers: [] };
    own.tiers.push(tier);
    if (steps.length > 0) found.set(steps.join(), own);
  }
  return [...found.values()];
}

/** Room for words over the plot or under it, in the tiers where they need more than there is. */
function Room({ heights }: { heights: StairRoom["over"] }) {
  if (heights.every((height) => height === 0)) return null;
  return (
    <div aria-hidden className="h-(--y) impact-mark" style={markProps({ ys: heights }).style} />
  );
}

/**
 * How many steps have no words beside them, and what they came to, so that what can be read adds up to
 * the sum. It opens them. Which ones they are differs by the width: there is a line for each of them,
 * and one shows. Where the words are a list, that has all of them.
 */
function Bare({
  view,
  moved,
  bare,
  active,
  light,
  onRead,
  className,
}: {
  view: View;
  moved: readonly PlacedEvent[];
  bare: readonly BareSteps[];
  active: number | null;
  light: ReturnType<typeof lightOf>;
  onRead: OnRead;
  className?: string;
}) {
  if (bare.length === 0) return null;
  const lines = bare.map(({ steps, tiers }) => ({
    ...{ key: tiers.join(" "), lost: without(tiers) },
    events: steps.map((at) => moved[at]!),
  }));
  return (
    <div
      data-lost={without(bare.flatMap(({ tiers }) => tiers))}
      className={cn("[display:var(--chip,block)] impact-mark", className)}
    >
      <Folded
        slot="impact-bare"
        line={lines.map(({ key, lost, events }) => (
          <span
            key={key}
            data-lost={lost}
            className="[display:var(--chip,flex)] gap-2.5 impact-mark"
          >
            <Count count={events.length} lit={events.some((event) => event.key === active)} />
            <Some
              view={view}
              events={events}
              alone={events.length === moved.length}
              className="pt-0.5 leading-5"
            />
          </span>
        ))}
      >
        {lines.map(({ key, lost, events }) => (
          <div key={key} data-lost={lost} className="[display:var(--chip,block)] impact-mark">
            <MovedList {...{ view, events, light, onRead }} twice />
          </div>
        ))}
      </Folded>
    </div>
  );
}

/**
 * Something happened that day, and nothing came of it. It stands on the line, or hangs from it. Kept
 * while another is read: they are drawn for every width.
 */
const NotchMark = memo(function NotchMark({
  notch,
  hangs,
  lit,
  current,
}: {
  notch: Notch;
  hangs: boolean;
  lit: boolean;
  /** Lit from outside, in Indigo: a thin one would only differ by its hue. */
  current: boolean;
}) {
  return (
    <span
      data-slot="impact-notch"
      data-notch={notch.days.join(" ")}
      className={cn(
        "absolute transition-[scale,background-color] spring-settle",
        current ? "h-3.5 w-0.5 bg-accent" : "h-2 w-px bg-fg-muted",
        current ? forcedPicked.box : forcedBox.text,
        hangs ? "origin-bottom" : "origin-top",
        hangs ? (current ? "bottom-0" : "bottom-1.5") : current ? "top-0" : "top-1",
        lit && !current && "bg-fg spring-snap motion-safe:scale-y-150",
      )}
      style={{ left: pixel(notch.x, (current ? 1 : 0.5) - notch.shift) }}
    />
  );
});

/** What is read, on Ink: over its step, or under the notch on the line. */
function Sheets({
  view,
  read,
  marks,
  level,
  hangs,
}: {
  view: View;
  read: Reading | null;
  marks: readonly Mark[];
  level: number;
  hangs: boolean;
}) {
  const gone = useLeaving(read);
  return [gone, read].map((shown) => {
    if (!shown) return null;
    // The days may have moved on since it was read: what is outside them now has no place.
    const own = eventsOf(view, shown).filter(({ on, result }) => result === "moved" || on !== null);
    const mark = marks.find(({ event }) => event === own[0]);
    const [first, last] = [own[0], own.at(-1)];
    if (!first || !last) return null;
    const x = mark?.step.x ?? view.impact.frame.xs[first.on!]!;
    const title = mark
      ? view.daysOf(first)
      : first.on === last.on
        ? view.dayOf(first)
        : view.daysOf({ ...first, from: first.on!, to: last.on! });
    const place = {
      "data-shown": shown === read || undefined,
      className: cn("absolute right-0 w-max", pointerFade),
      style: {
        // Over a step that rises, and what stands on it, or under one that falls: the way it came
        // from is where the stair leaves room, and no words but its own.
        top: !mark
          ? `calc(${pct(level)} + 16px)`
          : hangs
            ? "calc(max(var(--foot), var(--y) + 18px) + 8px)"
            : "calc(min(var(--foot), var(--y) - 18px) - 8px)",
        // It ends at its mark, and begins no further out than the plot.
        translate: `max(14px, 100% - ${percentOf(x)}cqw) ${mark && !hangs ? "-100%" : "0"}`,
      },
    };
    return (
      <div
        key={shown.key}
        aria-hidden
        data-slot="impact-sheet"
        {...mark?.props}
        className={cn(lane, "z-10", mark && "impact-mark")}
        style={{ ...mark?.props.style, ...laneAt(x) }}
      >
        <div {...place} className={cn(place.className, "[display:var(--sheet,block)]")}>
          <Sheet view={view} events={own} title={title} />
        </div>
        {/* Its words stand there: only what they leave out is said, its whole name. */}
        {mark && view.shortOf(first) !== view.nameOf(first) && (
          <div {...place} className={cn(place.className, "[display:var(--sheet-name,none)]")}>
            <WholeName view={view} event={first} />
          </div>
        )}
      </div>
    );
  });
}

/** How near a mark has to be to be read, in px: less than the next chip, more than its own line. */
const REACH = 16;

/** What lies under the pointer: a chip, its words, a step, else the nearest notch. */
function marksAt(
  event: PointerEvent<HTMLElement>,
  { impact: { others } }: View,
): readonly number[] {
  const own = eventAt(event);
  // A chip or its words, which nothing else lies on.
  if (own.length > 0 && !(event.target as Element).matches("path[data-event]")) return own;
  let best: { far: number; days: string } | undefined;
  // They are drawn for every width, and one of them is shown.
  const layer = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-tiers]")].find(
    (tiers) => tiers.checkVisibility({ visibilityProperty: true }),
  );
  for (const notch of layer?.querySelectorAll<HTMLElement>("[data-notch]") ?? []) {
    const { left, top, bottom } = notch.getBoundingClientRect();
    const far = Math.abs(event.clientX - left);
    const off = Math.max(top - event.clientY, event.clientY - bottom);
    if (far > REACH / 2 || off > REACH || (best && best.far <= far)) continue;
    best = { far, days: notch.dataset.notch! };
  }
  // A step's shape reaches down to the line its neighbours' notches hang from: they come first.
  if (!best) return own;
  const days = best.days.split(" ").map(Number);
  return others.filter(({ on }) => on !== null && days.includes(on)).map(({ key }) => key);
}
