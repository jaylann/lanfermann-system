import type { CSSProperties, KeyboardEvent, MouseEvent } from "react";

import {
  forcedDotRing,
  forcedFlag,
  forcedHairline,
  forcedSpan,
} from "@/internal/chart/forced-colors";
import type { KeyedMarker } from "@/internal/chart/group";
import { centredAlong, lane, laneAt } from "@/internal/chart/lane";
import {
  type ChartMarker,
  flagLook,
  hasFlag,
  markerInk,
  markerPaint,
  type MarkerPlaces,
} from "@/internal/chart/markers";
import type { ReadoutNote } from "@/internal/chart/readout";
import { cn } from "@/lib/cn";

/** The room above a plot with markers for their flags, in px (`pt-5` on the plot's grid). */
export const FLAG_STRIP = 20;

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
  color: markerPaint(marker.tone).fill,
  forced: markerInk(marker),
  ground: !hasFlag(marker),
});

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
              {marker.label}
            </a>
          ) : (
            marker.label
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

/**
 * The markers, under the lines: a quiet band over each span, a hairline at each moment, and a
 * small flag above the plot for each point that has any: a disc for one, its count for several.
 * A flag stands centred on its hairline, and by the right edge slides along so it never reaches
 * past the plot (`cqw` is the plot's width). Pointing at a flag reads its point, as anywhere in
 * the plot; one of a single linked marker is that link.
 */
export function MarkerLayer({
  places,
  xs,
  onMarkerClick,
  only,
  className,
}: {
  places: MarkerPlaces<KeyedMarker>;
  xs: readonly number[];
  onMarkerClick: OnMarkerClick | undefined;
  /** One half of it, for a group: its rules lie under every chart, its flags take the pointer. */
  only?: "rules" | "flags";
  className?: string;
}) {
  const last = xs.length - 1;
  // Half way to the neighbouring point: a span covers the whole stretch of its first and last.
  const before = (index: number) => (index > 0 ? (xs[index - 1]! + xs[index]!) / 2 : 0);
  const after = (index: number) => (index < last ? (xs[index]! + xs[index + 1]!) / 2 : 1);
  const item = "transition-opacity spring-settle in-data-live:starting:opacity-0";
  return (
    <div aria-hidden data-slot="time-series-chart-markers" className={cn(lane, className)}>
      {(only === "flags" ? [] : places.spans).map(({ from, to, marker, ...runs }) => {
        const left = before(from);
        const right = after(to);
        return (
          <div key={marker.key} className={cn(lane, item)} style={laneAt(right)}>
            <div
              data-slot="time-series-chart-span"
              data-quiet={marker.quiet || undefined}
              className={cn("absolute inset-y-0 right-0 bg-(--marker-wash)", forcedSpan(runs))}
              style={
                {
                  width: `${(right - left) * 100}%`,
                  "--marker-wash": `color-mix(in oklab, ${markerPaint(marker.tone).fill} ${marker.quiet ? 4 : 7}%, transparent)`,
                } as CSSProperties
              }
            />
          </div>
        );
      })}
      {places.flags.map(({ index, markers, moments }) => {
        const x = xs[index]!;
        const line = flagLook(moments);
        const look = flagLook(markers);
        const paint = markerPaint(look.tone);
        const linked = markers.length === 1 && markers[0]!.href ? markers[0]! : undefined;
        const ink = markerInk(look);
        const Flag = linked ? "a" : "span";
        const flag = cn(
          // A ring of the ground parts two flags on neighbouring points, as it parts a dot from
          // a line.
          "pointer-events-auto absolute right-0 bottom-full flex items-center justify-center rounded-full ring-2 ring-ground in-data-[slot=card]:ring-surface",
          // Both centred 10px above the plot, where the hairline ends.
          markers.length > 1
            ? "mb-0.5 h-4 min-w-4 px-1 text-xs leading-none font-medium tabular-nums"
            : "mb-1.5 size-2",
          ink === "quiet"
            ? "border bg-ground text-fg-muted in-data-[slot=card]:bg-surface"
            : undefined,
          forcedFlag[ink],
          forcedDotRing,
          linked && "touch-target",
        );
        return (
          <div key={index} className={cn(lane, item)} style={laneAt(x)}>
            {moments.length > 0 && only !== "flags" && (
              <div
                data-slot="time-series-chart-marker"
                data-quiet={line.quiet || undefined}
                className={cn(
                  "absolute right-0 bottom-0 w-px translate-x-1/2",
                  // Through several charts a rule is as many times the ink: a step fainter.
                  only
                    ? cn("-top-(--group-flag)", line.quiet ? "opacity-15" : "opacity-30")
                    : cn("-top-2.5", line.quiet ? "opacity-25" : "opacity-50"),
                  forcedHairline[line.quiet ? "quiet" : "text"],
                )}
                style={{ backgroundColor: markerPaint(line.tone).fill }}
              />
            )}
            {only !== "rules" && (
              <Flag
                href={linked?.href}
                tabIndex={linked ? -1 : undefined}
                onClick={linked && follow(linked, onMarkerClick)}
                data-slot="time-series-chart-flag"
                className={flag}
                style={{
                  ...centredAlong(x),
                  ...(ink === "quiet"
                    ? { borderColor: paint.fill }
                    : { backgroundColor: paint.fill, color: paint.on }),
                }}
              >
                {markers.length > 1 ? markers.length : null}
              </Flag>
            )}
          </div>
        );
      })}
    </div>
  );
}
