"use client";

import type { KeyedMarker } from "@/internal/chart/group";
import { lane } from "@/internal/chart/lane";
import type { OnMarkerClick } from "@/internal/chart/mark-chip";
import { MarkStrip, MarkStripLight, MarkStripRules } from "@/internal/chart/mark-strip";
import type { MarksSide, MarkStrip as Plan } from "@/internal/chart/mark-strip-plan";
import { hasFlag, type MarkerPlaces } from "@/internal/chart/markers";
import { cn } from "@/lib/cn";

import { MarkerLayer } from "./marker-layer";

/**
 * What the marks of a strip bring into a plot, under its lines: the ground of a span without a flag,
 * the lines of what counts, the light on the days being read, and the strip itself. In a group every
 * chart has the first three, and only the one it stands at the strip.
 */
export function StripLayer({
  strip,
  places,
  xs,
  lit,
  at,
  ink,
  side,
  holds,
  last = true,
  drawIn = false,
  live = false,
  pending = false,
  onMarkerClick,
  className,
}: {
  strip: Plan<KeyedMarker>;
  places: MarkerPlaces<KeyedMarker>;
  xs: readonly number[];
  /** The days being read that something happened on. */
  lit: readonly number[];
  /** The one the pointer is at, whether anything happened on it or not. */
  at: number | null;
  /** The colour of the chart's line, or of its text. */
  ink: string;
  side: MarksSide;
  /** The strip stands at this plot. */
  holds: boolean;
  /** What runs through the plot ends at it: off for all but the last chart of a group. */
  last?: boolean;
  drawIn?: boolean;
  live?: boolean;
  pending?: boolean;
  onMarkerClick: OnMarkerClick | undefined;
  /** For what runs through the plot: on to the next one, in a group. */
  className?: string;
}) {
  // Only what lasted is read on a day when nothing happened: on any other the strip stays as it is.
  const during = at !== null && strip.spans.some(({ from, to }) => from <= at && at <= to);
  const grounds = places.spans.filter(({ marker }) => !hasFlag(marker));
  return (
    <div className={cn(lane, "transition-opacity spring-settle", pending && "opacity-45")}>
      {grounds.length > 0 && (
        <MarkerLayer
          places={{ ...places, flags: [], spans: grounds }}
          layouts={[]}
          xs={xs}
          ink={ink}
          onMarkerClick={undefined}
          only="rules"
          className={className}
        />
      )}
      {/* Under the plot the marks stand at its foot, and their lines end there. */}
      {side === "over" && <MarkStripRules strip={strip} xs={xs} className={className} />}
      <MarkStripLight
        days={lit}
        xs={xs}
        ink={ink}
        ends={last}
        side={holds ? side : undefined}
        className={className}
      />
      {holds && (
        <MarkStrip
          strip={strip}
          xs={xs}
          lit={lit}
          at={during ? at : undefined}
          side={side}
          ink={ink}
          drawIn={drawIn}
          live={live}
          onMarkerClick={onMarkerClick}
        />
      )}
    </div>
  );
}
