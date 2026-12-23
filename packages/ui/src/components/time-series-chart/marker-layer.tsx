"use client";

import { Flag02Icon } from "@hugeicons/core-free-icons";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useState,
} from "react";

import { Icon } from "@/components/icon/icon";
import { forcedHairline, forcedMark, forcedSpan } from "@/internal/chart/forced-colors";
import type { KeyedMarker } from "@/internal/chart/group";
import { lane, laneAt } from "@/internal/chart/lane";
import { countOf, facesOf, MARK, type Mark, type MarkLayout } from "@/internal/chart/mark-layout";
import {
  type ChartMarker,
  flagLook,
  hasFlag,
  markerPaint,
  type MarkerPlaces,
  spokenOf,
} from "@/internal/chart/markers";
import type { ReadoutContent, ReadoutNote } from "@/internal/chart/readout";
import { cn } from "@/lib/cn";

/** The room above a plot with markers for their marks, in px (`pt-9` on the plot's grid). */
export const FLAG_STRIP = 36;

/** What a mark shows of a marker that brings no symbol. */
const NO_SYMBOL = Flag02Icon;

type OnMarkerClick = (marker: ChartMarker, event: MouseEvent<HTMLAnchorElement>) => void;

/**
 * What a click on a marker's link does besides following it (`onMarkerClick`): nothing where it
 * asks for a new tab or window, which is the browser's.
 */
const follow = (marker: KeyedMarker, onMarkerClick: OnMarkerClick | undefined) =>
  onMarkerClick &&
  ((event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    onMarkerClick(marker.own, event);
  });

/** A marker as a readout lists it. */
export const noteOf = (marker: KeyedMarker): ReadoutNote => ({
  key: String(marker.key),
  label: marker.label,
  kind: marker.kind,
  icon: marker.icon ?? NO_SYMBOL,
  color: markerPaint(marker.tone).fill,
  quiet: marker.quiet,
  leads: marker.href !== undefined,
  ground: !hasFlag(marker),
});

/** The most a readout lists of what happened; where it stands over a chart there is less room. */
const LISTED = { beside: 5, above: 3 };

/** What a readout lists, and in a line how many it leaves out. */
export function listNotes(
  notes: readonly ReadoutNote[],
  above: boolean,
  others: (count: number) => string,
): Pick<ReadoutContent, "notes" | "more"> {
  const most = above ? LISTED.above : LISTED.beside;
  // One more than fits takes the line that would only say so.
  if (notes.length <= most + 1) return { notes };
  // The caller's first ones stay, each in its place among the days.
  const telling = notes
    .map(({ key }) => Number(key))
    .toSorted((a, b) => a - b)
    .slice(0, most);
  return {
    notes: notes.filter(({ key }) => telling.includes(Number(key))),
    more: others(notes.length - most),
  };
}

/** What a mark of several days says: each day, and under it what happened on it. */
export const notesByDay = (
  days: readonly number[],
  places: MarkerPlaces<KeyedMarker>,
  momentAt: (index: number) => string,
): ReadoutNote[] =>
  places.flags
    .filter(({ index }) => days.includes(index))
    .flatMap(({ index, markers }) =>
      markers.map((marker) => ({ ...noteOf(marker), heading: momentAt(index) })),
    );

/** What a point says: first what happened on it, then the spans that run over it. */
export function notesAt(index: number, places: MarkerPlaces<KeyedMarker>): ReadoutNote[] {
  const own = places.flags.find((flag) => flag.index === index)?.markers ?? [];
  return [...own, ...places.at(index).filter((marker) => !own.includes(marker))].map(noteOf);
}

/**
 * The days of the mark under the pointer, if it is on one. A finger's events go on to where it went
 * down, so while it moves the page is asked what is under it.
 */
export function markAt(event: PointerEvent | MouseEvent): number[] | undefined {
  const under =
    event.type === "pointermove" && "pointerType" in event && event.pointerType !== "mouse"
      ? document.elementFromPoint(event.clientX, event.clientY)
      : event.target;
  const mark = under instanceof Element ? under.closest<HTMLElement>("[data-mark]") : null;
  return mark?.dataset.mark?.split(" ").map(Number);
}

/** Whether two points read the same mark, or none. */
export const sameMark = (a: readonly number[] | undefined, b: readonly number[] | undefined) =>
  a?.join() === b?.join();

/** The markers of a point in the table, each one's link with it. */
export function MarkerCell({
  markers,
  onMarkerClick,
}: {
  markers: readonly KeyedMarker[];
  onMarkerClick: OnMarkerClick | undefined;
}) {
  return (
    <td>
      {markers.map((marker, order) => (
        <span key={marker.key}>
          {order > 0 && ", "}
          {marker.href ? (
            // Out of the tab order, as the table is unseen: the keyboard reaches it with Enter
            // on the plot, a screen reader in the table.
            <a
              href={marker.href}
              data-marker={marker.key}
              tabIndex={-1}
              onClick={follow(marker, onMarkerClick)}
            >
              {spokenOf(marker)}
            </a>
          ) : (
            spokenOf(marker)
          )}
        </span>
      ))}
    </td>
  );
}

/**
 * Enter on a point follows the link of its only linked marker, the one in the `table`; whether it
 * has one. A click with the keys that are held, so Ctrl and Enter open a new tab as on any link.
 */
export function followOnlyLink(
  markers: readonly KeyedMarker[],
  table: HTMLElement | null,
  { ctrlKey, metaKey, shiftKey, altKey }: KeyboardEvent,
): boolean {
  const linked = markers.filter((marker) => marker.href);
  if (linked.length !== 1) return false;
  table?.querySelector(`a[data-marker="${linked[0]!.key}"]`)?.dispatchEvent(
    new window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      ctrlKey,
      metaKey,
      shiftKey,
      altKey,
    }),
  );
  return true;
}

/** When the line, which takes 900ms, is drawn past a share of the plot. */
const arrival = (x: number): number => Math.round(100 + 700 * x ** 1.6);

/**
 * The marks of the markers, under the lines. Over each span a quiet ground that thins out downwards.
 * Over the plot a raised chip for each day that has any, with the symbols of what happened: it can
 * be pressed or at least pointed at, so it is a fitting, the one raised part of a chart (Justin,
 * 2026-12-23). A short line that fades ties it to its day. Days whose chips would touch share one,
 * and where one of them lies past its underside a bracket carries their lines (`layMarks`).
 *
 * Pointing at a chip reads all of its days, anywhere else in the plot the day under the pointer;
 * the chip is lit in both cases (`lit`), and `MarkLight` lights the days. One of a single linked
 * marker is that link.
 */
export function MarkerLayer({
  places,
  layouts,
  xs,
  lit = [],
  ink,
  drawIn = false,
  live = false,
  onMarkerClick,
  only,
  className,
}: {
  places: MarkerPlaces<KeyedMarker>;
  layouts: readonly MarkLayout<KeyedMarker>[];
  xs: readonly number[];
  /** The days being read. */
  lit?: readonly number[];
  /** The colour of what is lit: the line's. */
  ink: string;
  /** Whether the marks arrive with the line, where the chart first shows. */
  drawIn?: boolean;
  /** Whether the chart has stood for a frame: what joins later comes in at once. */
  live?: boolean;
  onMarkerClick: OnMarkerClick | undefined;
  /** One half of it, for a group: its rules lie under every chart, its marks over the first. */
  only?: "rules" | "marks";
  className?: string;
}) {
  const last = xs.length - 1;
  // Half way to the neighbouring point: a span covers the whole stretch of its first and last.
  const before = (index: number) => (index > 0 ? (xs[index - 1]! + xs[index]!) / 2 : 0);
  const after = (index: number) => (index < last ? (xs[index]! + xs[index + 1]!) / 2 : 1);
  const item = "transition-opacity spring-settle in-data-live:starting:opacity-0";
  return (
    <div
      aria-hidden
      data-slot="time-series-chart-markers"
      className={cn(lane, className)}
      style={{ "--ink": ink } as CSSProperties}
    >
      {(only === "marks" ? [] : places.spans).map(({ from, to, marker, ...runs }) => {
        const left = before(from);
        const right = after(to);
        const flagged = hasFlag(marker);
        return (
          <div key={marker.key} className={cn(lane, item)} style={laneAt(right)}>
            <div
              data-slot="time-series-chart-span"
              data-quiet={marker.quiet || undefined}
              data-lit={(flagged && lit.includes(from)) || undefined}
              className={cn(
                "absolute inset-y-0 right-0 [--wash:var(--span)] data-lit:[--wash:var(--ink)]",
                forcedSpan(runs),
              )}
              style={
                {
                  width: `${(right - left) * 100}%`,
                  "--span": markerPaint(marker.tone).fill,
                } as CSSProperties
              }
            >
              <SpanGround
                quiet={marker.quiet === true}
                edges={flagged ? runs : undefined}
                even={only === "rules"}
              />
            </div>
          </div>
        );
      })}
      {only === "rules" &&
        places.flags.map(({ index, moments }) => {
          const look = flagLook(moments);
          return moments.length === 0 ? null : (
            <div key={index} className={cn(lane, item)} style={laneAt(xs[index])}>
              <div
                data-slot="time-series-chart-marker"
                data-quiet={look.quiet || undefined}
                className={cn(
                  "absolute -top-(--group-flag) right-0 bottom-0 w-px translate-x-1/2",
                  // Through several charts a rule is as many times the ink: a step fainter.
                  look.quiet ? "opacity-15" : "opacity-30",
                  forcedHairline[look.quiet ? "quiet" : "text"],
                )}
                style={{ backgroundColor: markerPaint(look.tone).fill }}
              />
            </div>
          );
        })}
      {only !== "rules" &&
        layouts.map(({ tiers, marks }) => (
          <div key={tiers[0]} data-tiers={tiers.join(" ")} className={cn(lane, "chart-marks")}>
            {marks.map((mark) => (
              <MarkOver
                key={mark.days.map(({ index }) => index).join(" ")}
                mark={mark}
                xs={xs}
                lit={lit.filter((day) => mark.days.some(({ index }) => index === day))}
                ties={only === undefined}
                arrives={drawIn && !live}
                onMarkerClick={onMarkerClick}
              />
            ))}
          </div>
        ))}
    </div>
  );
}

/**
 * A span's ground: a wash that thins out downwards, and for one with a mark an edge at each end.
 * Through the charts of a group it is one `even` ground: a fade would start again in each.
 */
function SpanGround({
  quiet,
  edges,
  even,
}: {
  quiet: boolean;
  edges: { startsBefore?: boolean; endsAfter?: boolean } | undefined;
  even: boolean;
}) {
  if (even)
    return (
      <div
        className={cn(
          "absolute inset-0 bg-(--wash) forced-colors:hidden",
          quiet ? "opacity-4" : "opacity-7",
        )}
      />
    );
  const edge =
    "absolute inset-y-0 w-px bg-linear-to-b from-(--wash) to-transparent to-70% forced-colors:hidden";
  return (
    <>
      <div
        className="absolute inset-0 bg-linear-to-b from-(--wash) to-transparent transition-opacity spring-settle forced-colors:hidden"
        style={{ opacity: quiet ? 0.06 : 0.11 }}
      />
      {edges && !edges.startsBefore && <div className={cn(edge, "left-0 opacity-35")} />}
      {edges && !edges.endsAfter && <div className={cn(edge, "right-0 opacity-35")} />}
    </>
  );
}

/** One mark over the plot: its chip, and what ties it to its days. */
function MarkOver({
  mark: { x, days, markers, bracket },
  xs,
  lit,
  ties,
  arrives,
  onMarkerClick,
}: {
  mark: Mark<KeyedMarker>;
  xs: readonly number[];
  /** Those of its days that are read. */
  lit: readonly number[];
  ties: boolean;
  arrives: boolean;
  onMarkerClick: OnMarkerClick | undefined;
}) {
  // Read once: a mark that joins later does not wait for a line that has long been drawn.
  const [delay] = useState(() => (arrives ? arrival(x) : undefined));
  const waits = delay === undefined ? undefined : ({ "--arrive": `${delay}ms` } as CSSProperties);
  const joins = "transition-opacity spring-settle in-data-live:starting:opacity-0";
  const look = flagLook(markers);
  const paint = markerPaint(look.tone);
  const faces = facesOf(markers);
  const count = countOf(faces);
  const linked = markers.length === 1 && markers[0]!.href ? markers[0]! : undefined;
  const Chip = linked ? "a" : "span";
  const first = xs[days[0]!.index]!;
  const last = xs[days.at(-1)!.index]!;
  return (
    <div
      className={cn(lane, joins)}
      style={
        {
          "--mark": look.tone === undefined ? "var(--ink)" : paint.fill,
          "--tie": paint.fill,
          ...waits,
        } as CSSProperties
      }
    >
      {(ties || bracket) && (
        <div className={cn(lane, delay !== undefined && "chart-mark-fade")}>
          {bracket &&
            [first, last].map((end, side) => (
              // In two halves, each hung from its day as the line below it is: laid out as one box,
              // its far end would be rounded apart from that line by a part of a pixel.
              <div key={side} className={lane} style={laneAt(end)}>
                <span className="absolute -top-1.5 right-0 w-px translate-x-1/2">
                  {/* At rest, and over its top the same in the line's colour while it is lit. */}
                  {[false, true].map((bright) => (
                    <span
                      key={String(bright)}
                      data-slot={bright ? undefined : "time-series-chart-bracket"}
                      className={cn(
                        "absolute top-0 border-t transition-opacity spring-settle",
                        side === 0
                          ? "left-0 rounded-tl-sm border-l"
                          : "right-0 rounded-tr-sm border-r",
                        bright
                          ? cn("h-1 border-(--mark)", lit.length > 0 ? "opacity-70" : "opacity-0")
                          : cn(
                              "border-(--tie)",
                              // In a group the rules go on from it, at their own strength.
                              ties
                                ? "h-7 [mask-image:linear-gradient(black,transparent)]"
                                : "h-1.5",
                              lit.length === days.length ? "opacity-0" : "opacity-55",
                            ),
                        bright ? "forced-colors:hidden" : forcedMark.bracket,
                      )}
                      style={{
                        width: `calc(${round((last - first) * 50)}cqw + 0.5px)`,
                      }}
                    />
                  ))}
                </span>
              </div>
            ))}
          {(ties ? days : []).map(({ index, markers: on }, order) => {
            // The bracket's own ends are the lines of its first and last day.
            const end = bracket && (order === 0 || order === days.length - 1);
            const reached = lit.includes(index);
            return end ? null : (
              <div key={index} className={lane} style={laneAt(xs[index])}>
                <span
                  data-slot="time-series-chart-marker"
                  data-quiet={flagLook(on).quiet || undefined}
                  className={cn(
                    "absolute right-0 w-px translate-x-1/2 bg-linear-to-b from-(--tie) to-transparent transition-opacity spring-settle",
                    "-top-1.5 h-7",
                    reached ? "opacity-0" : "opacity-55",
                    forcedMark.tie,
                  )}
                />
                {/* Lit, one even line from the mark to where `MarkLight` goes on. */}
                <span
                  className={cn(
                    "absolute right-0 w-px translate-x-1/2 bg-(--mark) transition-opacity spring-settle forced-colors:hidden",
                    "-top-1.5 h-1",
                    reached ? "opacity-70" : "opacity-0",
                  )}
                />
              </div>
            );
          })}
        </div>
      )}
      <div className={lane} style={laneAt(x)}>
        <span
          className={cn(
            "absolute right-0 bottom-full mb-1.5 flex",
            delay !== undefined && "chart-mark-drop",
          )}
          style={{
            // Centred on its days, and by an edge no further out than a chip centred on it.
            translate: `clamp(calc(100% - ${MARK.over}px - ${round(x * 100)}cqw), 50%, calc(${round((1 - x) * 100)}cqw + ${MARK.over}px))`,
          }}
        >
          <Chip
            href={linked?.href}
            tabIndex={linked ? -1 : undefined}
            onClick={linked && follow(linked, onMarkerClick)}
            data-slot="time-series-chart-flag"
            data-mark={days.map(({ index }) => index).join(" ")}
            data-quiet={look.quiet || undefined}
            data-lit={lit.length > 0 || undefined}
            className={cn(
              "pointer-events-auto relative flex h-6 min-w-6 items-center justify-center gap-1.5 rounded-full px-1.25 whitespace-nowrap",
              // The light starts here: a glow that follows the chip's own round.
              "before:absolute before:inset-0 before:rounded-full before:opacity-0 before:shadow-[0_3px_14px_1px_color-mix(in_oklab,var(--mark)_38%,transparent)] before:transition-opacity before:spring-settle data-lit:before:opacity-100 forced-colors:before:hidden",
              "transition-[scale,color,box-shadow] spring-seat hover:spring-snap active:spring-snap motion-safe:active:scale-94",
              look.quiet
                ? "bg-surface-quiet text-fg-muted inset-ring inset-ring-hairline"
                : "bg-raised depth-raised text-fg-body depth-tone-tile",
              look.tone !== undefined && "text-(--mark)",
              lit.length > 0 && "text-(--mark) spring-snap motion-safe:not-active:scale-106",
              lit.length > 0 && !look.quiet && "depth-raised-hover",
              linked && "touch-target",
              forcedMark.chip,
            )}
          >
            {faces.shown.map((marker) => (
              <Icon key={marker.key} icon={marker.icon ?? NO_SYMBOL} size={MARK.symbol} />
            ))}
            {count !== undefined && (
              <span className="text-xs leading-none font-medium tabular-nums">{count}</span>
            )}
          </Chip>
        </span>
      </div>
    </div>
  );
}

const round = (value: number) => Math.round(value * 1000) / 1000;
