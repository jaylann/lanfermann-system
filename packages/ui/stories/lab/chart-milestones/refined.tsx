/** The two finalists, answering the pointer. */

import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import type { CSSProperties, ReactNode } from "react";

import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";

import { type Kind, KINDS, type Milestone } from "./data";
import { type Cluster, clustersOf, type MarkedDay, type Plot, type Span } from "./place";

export type RefinedName = "plakette" | "schiene";

/** What the pointer is on: one day in the plot, or a whole mark with every day it stands for. */
export type Reach = { index: number; whole: boolean } | null;

export type RefinedProps = {
  plot: Plot;
  days: readonly MarkedDay[];
  spans: readonly Span[];
  reach: Reach;
  onReach: (reach: Reach) => void;
  /** Keeps a mark until it is pressed again, as a click on a point does in the hub. */
  onHold: (reach: Reach) => void;
};

export type Refined = {
  title: string;
  above: number;
  below: number;
  Layer: (props: RefinedProps) => ReactNode;
};

const at = (left: number, top: number): CSSProperties => ({ left, top });
const allQuiet = (items: readonly Milestone[]) => items.every(({ quiet }) => quiet);

/** The kinds in the order they matter: a deploy never pushes a launch out of a mark. */
const ORDER = Object.keys(KINDS) as Kind[];
const inOrder = (items: readonly Milestone[]) =>
  items.toSorted((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));

function facesOf(items: readonly Milestone[]): { kinds: Kind[]; more: number } {
  const kinds = [...new Set(inOrder(items).map(({ kind }) => kind))];
  if (kinds.length === items.length && items.length <= 3) return { kinds, more: 0 };
  if (kinds.length === 1) return { kinds, more: items.length };
  return { kinds: kinds.slice(0, 2), more: items.length - 2 };
}

const widthOf =
  (side: number, symbol: number, gap = 6) =>
  (items: readonly Milestone[]) => {
    const { kinds, more } = facesOf(items);
    return side + (kinds.length - 1) * (symbol + gap) + (more === 0 ? 0 : more > 9 ? 24 : 18);
  };

function Symbols({ items, size }: { items: readonly Milestone[]; size: number }) {
  const { kinds, more } = facesOf(items);
  return (
    <>
      {kinds.map((kind) => (
        <Icon key={kind} icon={KINDS[kind].icon} size={size} />
      ))}
      {more > 0 && (
        <span className="text-xs leading-none font-medium tabular-nums">
          {kinds.length > 1 ? `+${more}` : more}
        </span>
      )}
    </>
  );
}

/** A span: a wash that thins out downwards between two edges that do the same. */
function Stretch({ span, plot, on }: { span: Span; plot: Plot; on: boolean }) {
  const ink = (share: number) =>
    `color-mix(in oklab, var(${on ? "--lf-accent" : "--lf-text-muted"}) ${share}%, transparent)`;
  return (
    <div
      className="absolute"
      style={{
        ...at(span.left, 0),
        width: span.right - span.left,
        height: plot.height,
        background: `linear-gradient(${ink(on ? 14 : 9)}, ${ink(1)})`,
        borderInline: "1px solid",
        borderImage: `linear-gradient(${ink(on ? 60 : 38)}, transparent 70%) 1`,
      }}
    />
  );
}

/** The day on the line: a ring at rest, the pointer's dot when it is reached. */
function Pearl({ day, on, quiet }: { day: MarkedDay; on: boolean; quiet: boolean }) {
  return (
    <span className="absolute" style={at(day.x, day.y)}>
      <span
        className={cn(
          "absolute size-2.5 -translate-1/2 rounded-full bg-accent ring-2 ring-surface transition-[scale] spring-seat",
          on ? "scale-100" : "scale-60",
        )}
      />
      <span
        className={cn(
          "absolute size-[3px] -translate-1/2 rounded-full bg-surface transition-[scale] spring-snap",
          on ? "scale-0" : "scale-100",
          quiet && !on && "scale-125",
        )}
      />
    </span>
  );
}

/** Light on a day that is reached, from its mark to the foot, and the line down to its point. */
function Light({ day, plot, on, from }: { day: MarkedDay; plot: Plot; on: boolean; from: number }) {
  return (
    <>
      <span
        className={cn(
          "absolute w-10 -translate-x-1/2 transition-opacity spring-settle",
          on ? "opacity-100" : "opacity-0",
        )}
        style={{
          ...at(day.x, Math.min(from, 0)),
          height: plot.height - Math.min(from, 0),
          background: `linear-gradient(${from < 0 ? "to bottom" : "to top"}, color-mix(in oklab, var(--lf-accent) 22%, transparent), transparent)`,
          maskImage: "linear-gradient(90deg, transparent, black 45%, black 55%, transparent)",
        }}
      />
      <span
        className={cn(
          "absolute w-px -translate-x-1/2 bg-accent transition-[scale,opacity] spring-settle",
          from < 0 ? "origin-top" : "origin-bottom",
          on ? "scale-y-100 opacity-70" : "scale-y-0 opacity-0",
        )}
        style={{ ...at(day.x, Math.min(from, day.y)), height: Math.abs(day.y - from) }}
      />
    </>
  );
}

/**
 * What ties a mark to its days at rest: a short line that fades, and over several days a bracket
 * with round corners and one line for each.
 */
function Tie({ days, top, length }: { days: readonly MarkedDay[]; top: number; length: number }) {
  const [first, last] = [days[0]!, days.at(-1)!];
  const fade = "linear-gradient(black, transparent)";
  const between = days.length > 1 ? days.slice(1, -1) : days;
  return (
    <>
      {days.length > 1 && (
        <span
          className="absolute rounded-t-sm border border-b-0 border-fg-muted opacity-60"
          style={{
            ...at(first.x - 0.5, top),
            width: last.x - first.x + 1,
            height: length,
            maskImage: fade,
          }}
        />
      )}
      {between.map(({ index, x }) => (
        <span
          key={index}
          className="absolute w-px -translate-x-1/2 bg-fg-muted opacity-60"
          style={{ ...at(x, top), height: length, maskImage: fade }}
        />
      ))}
    </>
  );
}

const Arrives = ({
  x,
  plot,
  gone = false,
  children,
}: {
  x: number;
  plot: Plot;
  /** The light has taken its place. */
  gone?: boolean;
  children: ReactNode;
}) => (
  <div
    className={cn("chart-mark-arrive transition-opacity spring-settle", gone && "opacity-0")}
    style={arrival(x, plot)}
  >
    {children}
  </div>
);

/** The line takes 900ms to be drawn; a mark arrives as it is drawn past its day. */
const arrival = (x: number, plot: Plot): CSSProperties =>
  ({ "--arrive": `${Math.round(120 + (x / plot.width) ** 1.6 * 700)}ms` }) as CSSProperties;

const DAY = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const SHORT = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", timeZone: "UTC" });
const written = (day: string, format = DAY) => format.format(new Date(`${day}T00:00:00Z`));

/** The most a sheet lists: beside its day, and over the chart, where a phone has less room. */
const SHOWN = { beside: 5, above: 3 };

/**
 * What a mark says, beside its day so the line stays in sight: the readout's sheet, on Ink. Where
 * half the plot does not hold it (a phone), it stands over the chart, as the kit's readouts do.
 * `foot` hangs it from the bottom, over a rail that must stay free.
 */
function Said({
  days,
  plot,
  over,
  foot = false,
}: {
  days: readonly MarkedDay[];
  plot: Plot;
  /** How high the marks stand over the plot, for a sheet over the chart. */
  over: number;
  foot?: boolean;
}) {
  const [first, last] = [days[0]!, days.at(-1)!];
  const above = plot.width / 2 < 284;
  const width = above ? Math.min(288, plot.width + plot.left) : 272;
  const after = plot.width - last.x - 14 >= width || plot.width - last.x > first.x;
  const middle = (first.x + last.x) / 2;
  const left = above
    ? Math.min(plot.width - width, Math.max(-plot.left, middle - width / 2))
    : after
      ? last.x + 14
      : first.x - 14 - width;
  const place: CSSProperties = above
    ? { bottom: plot.height + over + 8 }
    : foot
      ? { bottom: 8 }
      : { top: 8 };
  // The first few, in the days' order; the rest are counted.
  const most = above ? SHOWN.above : SHOWN.beside;
  const listed = days.flatMap((day) => inOrder(day.items).map((item) => ({ day, item })));
  const shownItems = listed.slice(0, most);
  return (
    <div
      data-theme="ink"
      className="absolute z-10 flex flex-col gap-2 rounded-lg bg-sheet px-3 py-2.5 text-sm text-fg depth-floating transition-[opacity,translate] spring-settle starting:translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0"
      style={{ ...place, left, width }}
    >
      {days.map((day) => {
        const shown = shownItems.filter((entry) => entry.day === day).map(({ item }) => item);
        if (shown.length === 0) return null;
        return (
          <div key={day.index} className="flex flex-col gap-1.5">
            <p className="text-xs text-fg-muted">{written(day.date)}</p>
            <ul className="flex flex-col gap-1.5">
              {shown.map((item) => (
                <li key={item.id} className="flex items-start gap-2">
                  <Icon icon={KINDS[item.kind].icon} size={14} className="mt-[3px] text-fg-muted" />
                  <span className="min-w-0 flex-1 leading-snug text-pretty">
                    {item.title}{" "}
                    <span className="whitespace-nowrap text-fg-muted">
                      · {KINDS[item.kind].name}
                      {item.until && `, bis ${written(item.until, SHORT)}`}
                    </span>
                  </span>
                  {item.href && (
                    <Icon icon={ArrowUpRight01Icon} size={14} className="mt-[3px] text-fg-muted" />
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {listed.length > most && (
        <p className="text-xs text-fg-muted">{listed.length - most} weitere</p>
      )}
    </div>
  );
}

const CHIP =
  "pointer-events-auto flex items-center justify-center gap-1.5 rounded-full whitespace-nowrap";

/** The raised chip: a fitting, so it rises under the pointer and goes down under a press. */
function Chip({
  items,
  on,
  className,
  style,
  symbol = 13,
  mark,
  ...props
}: {
  items: readonly Milestone[];
  on: boolean;
  symbol?: number;
  mark: string;
  className?: string;
  /** Its middle; the wrapper carries the arrival, the chip the press. */
  style: CSSProperties;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onClick: () => void;
}) {
  return (
    <span className="chart-mark-drop absolute -translate-1/2" style={style}>
      <button
        type="button"
        data-mark={mark}
        tabIndex={-1}
        className={cn(
          CHIP,
          "cursor-pointer transition-[scale,box-shadow,color,background-color] spring-seat active:scale-94 active:spring-snap",
          allQuiet(items)
            ? "bg-surface-quiet text-fg-muted inset-ring inset-ring-hairline"
            : "bg-raised depth-raised depth-tone-tile",
          on ? "scale-108 depth-raised-hover text-accent spring-snap" : "text-fg-body",
          className,
        )}
        {...props}
      >
        <Symbols items={items} size={symbol} />
      </button>
    </span>
  );
}

/** The mark that is reached, and which of its days: the one in the plot, or all of a mark's. */
function reachedOf(clusters: readonly Cluster[], reach: Reach) {
  const cluster = clusters.find(({ days }) => days.some(({ index }) => index === reach?.index));
  const days = cluster?.days.filter(({ index }) => reach?.whole || index === reach?.index) ?? [];
  return { cluster, days };
}

const covers = (span: Span, days: readonly MarkedDay[]) =>
  days.some(({ items }) => items.some(({ id }) => id === span.item.id));

/** A: raised chips over the plot. */
function Plakette({ plot, days, spans, reach, onReach, onHold }: RefinedProps) {
  const width = widthOf(24, 13);
  const clusters = clustersOf(days, width, plot.width, 6);
  const reached = reachedOf(clusters, reach);
  return (
    <>
      {spans.map((span) => (
        <Stretch key={span.item.id} span={span} plot={plot} on={covers(span, reached.days)} />
      ))}
      {clusters.map((cluster) => {
        const { key, x, days: on, items } = cluster;
        const lit = cluster === reached.cluster;
        return (
          <div key={key}>
            <Arrives x={x} plot={plot} gone={lit}>
              <Tie days={on} top={-6} length={26} />
            </Arrives>
            {on.map((one) => (
              <div key={one.index}>
                <Light day={one} plot={plot} on={reached.days.includes(one)} from={-6} />
                <Arrives x={one.x} plot={plot}>
                  <Pearl day={one} on={reached.days.includes(one)} quiet={allQuiet(one.items)} />
                </Arrives>
              </div>
            ))}
            <Chip
              mark={key}
              items={items}
              on={lit}
              className="h-6 min-w-6 px-1.25"
              style={{ ...at(x, -19), ...arrival(x, plot) }}
              onPointerEnter={() => onReach({ index: on[0]!.index, whole: true })}
              onPointerLeave={() => onReach(null)}
              onClick={() => onHold({ index: on[0]!.index, whole: true })}
            />
          </div>
        );
      })}
      {reached.days.length > 0 && (
        <Said
          key={reached.days.map(({ index }) => index).join()}
          days={reached.days}
          plot={plot}
          over={34}
        />
      )}
    </>
  );
}

/** C: the chips on a rail of their own between the plot and the dates. */
function Schiene({ plot, days, spans, reach, onReach, onHold }: RefinedProps) {
  const middle = plot.height + 20;
  const width = widthOf(22, 12);
  const clusters = clustersOf(days, width, plot.width, 5);
  const reached = reachedOf(clusters, reach);
  return (
    <>
      <span className="absolute h-px bg-hairline" style={{ ...at(0, middle), width: plot.width }} />
      {spans.map((span) => (
        <span
          key={span.item.id}
          className={cn(
            "absolute h-1.5 rounded-full transition-colors spring-settle",
            covers(span, reached.days) ? "bg-accent/70" : "bg-accent/25",
          )}
          style={{ ...at(span.left, middle - 2.5), width: span.right - span.left }}
        />
      ))}
      {clusters.map((cluster) => {
        const { key, x, days: on, items } = cluster;
        const lit = cluster === reached.cluster;
        return (
          <div key={key}>
            {on.map((one) => (
              <div key={one.index}>
                <span
                  className="absolute h-1.5 w-px -translate-x-1/2 bg-fg-muted/60"
                  style={at(one.x, plot.height)}
                />
                <Light day={one} plot={plot} on={reached.days.includes(one)} from={middle - 11} />
                <Arrives x={one.x} plot={plot}>
                  <Pearl day={one} on={reached.days.includes(one)} quiet={allQuiet(one.items)} />
                </Arrives>
              </div>
            ))}
            <Chip
              mark={key}
              items={items}
              on={lit}
              symbol={12}
              className="h-5.5 min-w-5.5 px-1.25"
              style={{ ...at(x, middle), ...arrival(x, plot) }}
              onPointerEnter={() => onReach({ index: on[0]!.index, whole: true })}
              onPointerLeave={() => onReach(null)}
              onClick={() => onHold({ index: on[0]!.index, whole: true })}
            />
          </div>
        );
      })}
      {reached.days.length > 0 && (
        <Said
          key={reached.days.map(({ index }) => index).join()}
          days={reached.days}
          plot={plot}
          over={0}
          foot
        />
      )}
    </>
  );
}

export const REFINED: Record<RefinedName, Refined> = {
  plakette: { title: "A Plakette", above: 36, below: 0, Layer: Plakette },
  schiene: { title: "C Schiene", above: 0, below: 36, Layer: Schiene },
};
