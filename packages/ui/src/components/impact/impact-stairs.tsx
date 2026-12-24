"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useMemo,
  useRef,
  useState,
} from "react";

import { TimeLabels } from "@/components/time-series-chart/time-labels";
import { useTouchElsewhere } from "@/internal/chart/cell-reading";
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
import { SIZE } from "@/internal/chart/path";
import { pct } from "@/internal/chart/row-axis";
import { tickLabel, timeTicks } from "@/internal/chart/time";
import { useSaid } from "@/internal/chart/use-details";
import { useLeaving } from "@/internal/chart/use-leaving";
import { usualPaint } from "@/internal/chart/usual";
import { dotted } from "@/internal/chart/usual-marks";
import { clickWithKeys } from "@/internal/link-click";
import { textWidth } from "@/internal/text-width";
import { cn } from "@/lib/cn";

import { clearTicks } from "./clear-ticks";
import { directionOf, type PlacedEvent } from "./impact";
import { Others } from "./impact-others";
import {
  Amount,
  amountWidth,
  Chip,
  type ImpactProps,
  MovedList,
  Name,
  Sheet,
  SoFar,
  Summary,
  TEXT,
  Total,
  useImpact,
  type View,
  WholeName,
} from "./impact-parts";
import { insetOf, layTiers, type StairPlaces, sumTop, wideHeight } from "./stairs-labels";
import { levelsOf, stairs, type Step } from "./stairs-shape";

export type ImpactStairsProps = ImpactProps;

/** What is read: an event that moved the figure, or the days of a notch. */
type Reading = {
  /** One of the mark that is read, and the events it stands for: the only one that moved it, or those of a notch. */
  key: string;
  event?: number;
  keys: readonly number[];
  by: "mouse" | "touch" | "keys";
  /** Which events stood at those keys: in a list that grew at its front there are others now. */
  of: string;
};

const eventsAt = ({ impact }: View, keys: readonly number[]) =>
  [...impact.moved, ...impact.others]
    .filter(({ key }) => keys.includes(key))
    .map(({ time, own }) => `${time} ${own.label}`)
    .join("|");

const percentOf = (share: number) => Math.round(share * 1e5) / 1e3;
/** Where a line 1px wide begins that stands on a place of the plot: on a pixel of the screen. */
const pixel = (x: number, off = 0.5) => `round(${percentOf(x)}cqw - ${off}px, var(--chart-pixel))`;

/**
 * A year of a figure as a stair: level where all was as usual, a step where something moved it, as high
 * as what that brought. So it is seen what each brought, when it was, and what all of it came to; and
 * how many moved nothing, which is mostly the longer list. They have a notch each on the line of the
 * usual, and open under it.
 *
 * Use it for a year or a quarter of what was done against one figure. For the same events held against
 * each other from one start, and against chance, there is the `ImpactFan`; for the figure day by day a
 * `TimeSeriesChart` with `markers`.
 *
 * It judges nothing: `result` says which event moved the figure, by the rule the page has for that
 * everywhere. What an event brought it works out itself, so steps, amounts and their sum agree.
 */
export function ImpactStairs({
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
}: ImpactStairsProps) {
  const view = useImpact({
    ...{ data, events, interval, format, better, colors, onEventClick, active, masked },
    ...{ locale, timeZone },
  });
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
  const places = useMemo(
    () => layTiers(items, level).map(markProps),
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
        frame.at,
        (tick) => tickLabel(tick, language, clock.zone),
      ),
    [frame, clock, language],
  );

  const { read, onRead, readingOf, said, plot } = useReading(view);
  const lit = read?.event;
  // Lit from outside, until something is read here.
  const chip = read ? lit : view.active;
  const chosen = others.find(({ key }) => key === view.active)?.on ?? null;
  const paint = (event: PlacedEvent) => usualPaint(directionOf(event.amount), better, colors);
  const rest = useMemo(
    () => <Others view={view} events={others} alone={flat} className="mt-4" />,
    [view, others, flat],
  );

  return (
    <figure
      data-slot="impact-stairs"
      aria-label={label}
      className={cn(
        "@container/impact min-w-0 [--ink:var(--lf-text)] [--mark:var(--lf-text)]",
        className,
      )}
      {...props}
    >
      <Summary view={view} summary={summary} className="mb-6" />
      <div
        className={cn(
          "grid",
          !flat && "@min-[792px]/impact:grid-cols-[minmax(0,1fr)_10.75rem]",
          // Or a chip at the very end would reach out over it, and a phone's page with it.
          insetOf(items) > 0 && "pr-3 @min-[792px]/impact:pr-0",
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
            className={cn("relative", flat ? "h-0" : "h-47.5 @min-[792px]/impact:h-(--wide)")}
            style={{ "--wide": `${wide}px` } as CSSProperties}
          >
            <div className={cn("absolute inset-0", drawIn && "chart-draw")}>
              <svg {...drawing}>
                {marks.map(({ event, step }) => (
                  <path
                    key={event.key}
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
                    key={event.key}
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
                key={event.key}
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
              <ol className="hidden @min-[792px]/impact:contents">
                {marks.map(({ event, step, arrive, props: places }) => (
                  <li key={event.key} data-event={event.key} {...places} className="impact-mark">
                    <span
                      data-slot="impact-words"
                      className={cn(
                        "absolute top-(--y) flex impact-words flex-col text-sm leading-[18px] whitespace-nowrap",
                        arrive && "chart-mark-fade",
                      )}
                      style={{ left: pixel(step.x, 0), ...arrive }}
                    >
                      <Name view={view} event={event} short tabIndex={-1} />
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
              <div key={event.key} data-event={event.key} {...places} className="impact-mark">
                <span
                  className="absolute top-(--y) [display:var(--chip,flex)] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: pixel(step.x, 0) }}
                >
                  <span className={cn("flex", arrive && "chart-mark-drop")} style={arrive}>
                    <Chip view={view} event={event} lit={chip === event.key} />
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
                      {...{ notch, hangs, lit: read?.key === keyOf(notch) }}
                      chosen={chosen !== null && notch.days.includes(chosen)}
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
        </div>
        {!flat && (
          <div
            data-slot="impact-side"
            className="relative hidden @min-[792px]/impact:block"
            style={{ height: wide }}
          >
            {moved.length > 1 && (
              <Total
                view={view}
                value={total}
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
          read={lit}
          onRead={(key) => onRead(key === null ? null : readingOf(key, "mouse"))}
          total={total}
          className="mt-5 @min-[792px]/impact:hidden"
        />
      )}
      {rest}
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </figure>
  );
}

const drawing = {
  "aria-hidden": true,
  viewBox: `0 0 ${SIZE} ${SIZE}`,
  preserveAspectRatio: "none",
  className: "absolute inset-0 size-full overflow-visible",
} as const;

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
function markProps({ ys, lost, named, before }: StairPlaces) {
  const list = (tiers: readonly number[]) => (tiers.length > 0 ? tiers.join(" ") : undefined);
  return {
    ...{ "data-lost": list(lost), "data-named": list(named), "data-before": list(before) },
    style: Object.fromEntries(ys.map((y, tier) => [`--y-${tier}`, `${y}px`])) as CSSProperties,
  };
}

const keyOf = ({ days }: Pick<Notch, "days">) => `n${days.join(" ")}`;

/** Something happened that day, and nothing came of it. It stands on the line, or hangs from it. */
function NotchMark({
  notch,
  hangs,
  lit,
  chosen,
}: {
  notch: Notch;
  hangs: boolean;
  lit: boolean;
  /** Lit from outside, in Indigo. */
  chosen: boolean;
}) {
  return (
    <span
      data-slot="impact-notch"
      data-notch={notch.days.join(" ")}
      className={cn(
        "absolute h-2 w-px transition-[scale,background-color] spring-settle",
        chosen ? forcedPicked.box : forcedBox.text,
        hangs ? "bottom-1.5 origin-bottom" : "top-1 origin-top",
        lit || chosen ? "bg-fg spring-snap motion-safe:scale-y-150" : "bg-fg-muted",
        chosen && "bg-accent",
      )}
      style={{ left: pixel(notch.x, 0.5 - notch.shift) }}
    />
  );
}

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
    if (!shown || shown.of !== eventsAt(view, shown.keys)) return null;
    const mark = marks.find(({ event }) => event.key === shown.event);
    // The days may have moved on since it was read: what is outside them now has no place.
    const own = mark
      ? [mark.event]
      : view.impact.others.filter(({ key, on }) => shown.keys.includes(key) && on !== null);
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

/** What the pointer, a finger or the keys are on. */
function useReading(view: View) {
  const { impact, masked } = view;
  const { moved, others } = impact;
  const box = useRef<HTMLDivElement>(null);
  const [held, setRead] = useState<Reading | null>(null);
  const read = held && held.of === eventsAt(view, held.keys) ? held : null;
  const [said, say] = useSaid(masked);
  /** What a finger had read before it came down: only the second press on a chip follows its link. */
  const before = useRef<string>(undefined);

  const onRead = (next: Reading | null) => {
    if (next?.key !== read?.key || next?.by !== read?.by) setRead(next);
  };
  const readingOf = (event: number, by: Reading["by"]): Reading => ({
    ...{ key: `e${event}`, event, keys: [event], by },
    of: eventsAt(view, [event]),
  });

  /** What lies under the pointer: a chip, its words, a step, else the nearest notch. */
  const at = (event: PointerEvent<HTMLDivElement>): Reading | null => {
    const by = event.pointerType === "mouse" ? "mouse" : "touch";
    const own = (event.target as Element).closest<HTMLElement>("[data-event]");
    // Its chip or its words, which nothing else lies on.
    const reads = own && readingOf(Number(own.dataset.event), by);
    if (reads && !(own instanceof SVGElement)) return reads;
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
    if (!best) return reads ?? null;
    const days = best.days.split(" ").map(Number);
    const keys = others.filter(({ on }) => on !== null && days.includes(on)).map(({ key }) => key);
    return { key: keyOf({ days }), keys, by, of: eventsAt(view, keys) };
  };

  // What a finger reads stays until it presses somewhere else.
  useTouchElsewhere(box, read?.by === "touch", () => setRead(null));

  const plot = {
    ref: box,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse") return;
      before.current = read?.key;
      onRead(at(event));
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse") onRead(at(event));
    },
    onPointerLeave: (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse") onRead(null);
    },
    onClickCapture: (event: MouseEvent<HTMLDivElement>) => {
      if (read?.by !== "touch" || before.current === read.key) return;
      before.current = read.key;
      event.preventDefault();
      event.stopPropagation();
    },
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget || moved.length === 0) return;
      const last = moved.length - 1;
      const now = moved.findIndex(({ key }) => read?.event === key);
      const stops: Record<string, number | undefined> = {
        ArrowRight: now === -1 ? 0 : Math.min(last, now + 1),
        ArrowLeft: now === -1 ? last : Math.max(0, now - 1),
        Home: 0,
        End: last,
      };
      const to = stops[event.key];
      if (to !== undefined) {
        event.preventDefault();
        const next = moved[to]!;
        onRead(readingOf(next.key, "keys"));
        say(sentenceOf(view, next));
      } else if (event.key === "Escape" && read) {
        event.preventDefault();
        onRead(null);
      } else if (event.key === "Enter" && now !== -1) {
        const link = event.currentTarget.querySelector<HTMLAnchorElement>(
          `[data-event="${moved[now]!.key}"] a[href]`,
        );
        if (!link) return;
        event.preventDefault();
        clickWithKeys(link, event);
      }
    },
    onBlur: () => {
      if (read?.by === "keys") onRead(null);
    },
  };
  return { read, onRead, readingOf, said, plot };
}

/** An event as the keys say it: what it was, when, and what it brought. */
function sentenceOf(view: View, event: PlacedEvent): string {
  return `${view.nameOf(event)}, ${view.daysOf(event)}: ${view.openOf(event)}${view.said(event.amount)}`;
}
