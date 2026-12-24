"use client";

import { Flag02Icon } from "@hugeicons/core-free-icons";
import { Fragment, type MouseEvent } from "react";

import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";

import { forcedMark } from "./forced-colors";
import type { KeyedMarker } from "./group";
import { countOf, facesOf, MARK, type MarkFaces } from "./mark-layout";
import { MarkValue } from "./mark-value";
import { type ChartMarker, flagLook } from "./markers";

/** What a mark shows of a marker that brings no symbol. */
export const NO_SYMBOL = Flag02Icon;

export type OnMarkerClick = (marker: ChartMarker, event: MouseEvent<HTMLAnchorElement>) => void;

/**
 * What a click on a marker's link does besides following it (`onMarkerClick`): nothing where it
 * asks for a new tab or window, which is the browser's.
 */
export const follow = (marker: KeyedMarker, onMarkerClick: OnMarkerClick | undefined) =>
  onMarkerClick &&
  ((event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    onMarkerClick(marker.own, event);
  });

/** When the line, which takes 900ms, is drawn past a share of the plot. */
export const arrival = (x: number): number => Math.round(100 + 700 * x ** 1.6);

/** Between two that happened, where a value belongs to one of them. */
const Parting = () => <span className="h-3 w-px bg-line" />;

/**
 * The raised chip of what happened, alone: 24px high, with the symbols of its markers. Whoever draws
 * it places it. One of a single linked marker is that link.
 */
export function MarkChip({
  days,
  markers,
  faces = facesOf(markers),
  lit,
  opens = false,
  onMarkerClick,
  className,
}: {
  /** The points it stands for: pointing at it reads them. */
  days: readonly number[];
  markers: readonly KeyedMarker[];
  /** What it shows, where that is not what its markers say by themselves. */
  faces?: MarkFaces<KeyedMarker>;
  lit: boolean;
  /** Pressing it opens what it stands for (`useMarkList`), and it says so. */
  opens?: boolean;
  onMarkerClick?: OnMarkerClick;
  className?: string;
}) {
  const look = flagLook(markers);
  const count = countOf(faces);
  const valued = faces.shown.some(({ value }) => value !== undefined);
  const linked = markers.length === 1 && markers[0]!.href ? markers[0]! : undefined;
  const Chip = linked ? "a" : "span";
  return (
    <Chip
      href={linked?.href}
      tabIndex={linked ? -1 : undefined}
      onClick={linked && follow(linked, onMarkerClick)}
      data-slot="time-series-chart-flag"
      data-mark={days.join(" ")}
      data-quiet={look.quiet || undefined}
      data-lit={lit || undefined}
      data-opens={opens || undefined}
      className={cn(
        "pointer-events-auto relative flex h-6 min-w-6 items-center justify-center gap-1.5 rounded-full px-1.25 whitespace-nowrap",
        // The light starts here: a glow that follows the chip's own round.
        "before:absolute before:inset-0 before:rounded-full before:opacity-0 before:shadow-[0_3px_14px_1px_color-mix(in_oklab,var(--mark)_38%,transparent)] before:transition-opacity before:spring-settle data-lit:before:opacity-100 forced-colors:before:hidden",
        "transition-[scale,color,box-shadow] spring-seat hover:spring-snap active:spring-snap motion-safe:active:scale-94",
        look.quiet
          ? "bg-surface-quiet text-fg-muted inset-ring inset-ring-hairline"
          : "bg-raised depth-raised text-fg-body depth-tone-tile",
        look.tone !== undefined && "text-(--mark)",
        lit && "text-(--mark) spring-snap motion-safe:not-active:scale-106",
        lit && !look.quiet && "depth-raised-hover",
        opens && "cursor-pointer",
        (linked || opens) && "touch-target",
        forcedMark.chip,
        className,
      )}
    >
      {faces.shown.map((marker, at) => (
        <Fragment key={marker.key}>
          {/* A value belongs to one of them: a line parts it from the next. */}
          {at > 0 && valued && <Parting />}
          <Icon icon={marker.icon ?? NO_SYMBOL} size={MARK.symbol} />
          <MarkValue of={marker} className="-ml-0.5 text-xs leading-none last:pr-0.5" />
        </Fragment>
      ))}
      {count !== undefined && valued && <Parting />}
      {count !== undefined && (
        <span
          className={cn(
            "text-xs leading-none font-medium tabular-nums",
            // Beside what one of them did it is no second figure, nor the last symbol's.
            valued && "text-fg-muted",
          )}
        >
          {count}
        </span>
      )}
    </Chip>
  );
}
