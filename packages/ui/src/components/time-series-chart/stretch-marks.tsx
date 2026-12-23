import { memo, type ReactNode } from "react";

import { Icon } from "@/components/icon/icon";
import { forcedMark } from "@/internal/chart/forced-colors";
import type { GroupStretch, GroupStretches } from "@/internal/chart/group";
import { lane, laneAt } from "@/internal/chart/lane";
import { MARK, MARK_TIERS } from "@/internal/chart/mark-layout";
import type { ChartStretch } from "@/internal/chart/stretches";
import { cn } from "@/lib/cn";

/** The room the chips and their brackets take over the first plot, in px (`--group-strip`). */
export const STRETCH_STRIP = 38;

/** The least a chip takes with the day it begins on, and with its symbol alone, in px. */
const DATED = 84;
const BARE = MARK.side + 1;

/** The symbol of what happened; a plain question mark where nobody knows. */
export const StretchFace = ({ stretch }: { stretch: ChartStretch }) =>
  stretch.icon ? (
    <Icon icon={stretch.icon} size={MARK.symbol} />
  ) : (
    <span aria-hidden className="w-3.25 text-center text-fg-muted">
      ?
    </span>
  );

/** The look of a stretch's chip, the raised fitting of a chart's marks: over the plots and in the list. */
export const stretchChip = (lit: boolean) =>
  cn(
    "pointer-events-auto relative flex h-6 min-w-6 cursor-pointer items-center justify-center gap-1.5 rounded-full px-1.25 text-xs leading-none font-medium whitespace-nowrap",
    "bg-raised depth-raised text-fg-body depth-tone-tile",
    // The light a mark over a chart has while it is read (`MarkerLayer`).
    "before:absolute before:inset-0 before:rounded-full before:opacity-0 before:shadow-[0_3px_14px_1px_color-mix(in_oklab,var(--lf-accent)_38%,transparent)] before:transition-opacity before:spring-settle data-lit:before:opacity-100 forced-colors:before:hidden",
    "transition-[scale,color,box-shadow] spring-seat hover:spring-snap active:spring-snap motion-safe:active:scale-94",
    lit && "depth-raised-hover text-accent spring-snap motion-safe:not-active:scale-106",
    "touch-target",
    forcedMark.chip,
  );

type Chips = { tiers: number[]; dated: boolean; chips: readonly GroupStretch[] };

/**
 * Of `placed` those whose chips stand `room` px apart in a plot of `width`, from the left, each where it
 * is drawn: one near an edge is moved in from there (`alongTheEdge`), towards the next.
 */
function apart(placed: readonly GroupStretch[], width: number, room: number) {
  const inset = room / 2 - MARK.over;
  const drawnAt = ({ start, end }: GroupStretch) =>
    Math.min(width - inset, Math.max(inset, ((start + end) / 2) * width));
  const chips: GroupStretch[] = [];
  for (const each of placed) {
    const before = chips.at(-1);
    if (!before || drawnAt(each) - drawnAt(before) >= room) chips.push(each);
  }
  return chips;
}

/**
 * The chips of a plot at each of its widths (`MARK_TIERS`): with the day each begins on where all have
 * the room, else with their symbols alone. One that would lie on the chip before it is left out, and
 * where that would be more than every third, all of them are.
 */
export function chipTiers(placed: readonly GroupStretch[]): Chips[] {
  const sets: Chips[] = [];
  if (placed.length === 0) return sets;
  MARK_TIERS.forEach((width, tier) => {
    const dated = apart(placed, width, DATED).length === placed.length;
    const chips = dated ? placed : apart(placed, width, BARE);
    if (placed.length - chips.length > Math.ceil(placed.length / 3)) return;
    const same = sets.find(
      (set) =>
        set.dated === dated &&
        set.chips.length === chips.length &&
        set.chips.every((chip, index) => chip === chips[index]),
    );
    if (same) same.tiers.push(tier);
    else sets.push({ tiers: [tier], dated, chips });
  });
  return sets;
}

/**
 * The stretches over the first plot: a bracket as wide as its days for each, and a chip on it that
 * reads it in every lane (`chipTiers`). A bracket without one is read and pressed as well, and the
 * list under the charts has them all.
 */
export const StretchMarks = memo(function StretchMarks({
  stretches: { placed, lit },
}: {
  stretches: GroupStretches;
}) {
  const joins = "transition-opacity spring-settle in-data-live:starting:opacity-0";
  return (
    <div
      aria-hidden
      data-slot="time-series-chart-stretch-marks"
      className={cn(lane, joins, "touch-row")}
    >
      {placed.map(({ index, start, end }) => (
        // From the chip down to the plot, so nothing goes dark on the way from one to the other.
        <span
          key={index}
          data-stretch={index}
          className="pointer-events-auto absolute bottom-full cursor-pointer"
          style={{ ...over(start, end), height: STRETCH_STRIP }}
        >
          <span
            data-slot="time-series-chart-bracket"
            className={cn(
              bracket,
              "bottom-0 border-line transition-opacity spring-snap forced-colors:border-[CanvasText]",
              lit?.index === index && "opacity-0",
            )}
          />
        </span>
      ))}
      {chipTiers(placed).map(({ tiers, dated, chips }) => (
        <div key={tiers[0]} data-tiers={tiers.join(" ")} className={cn(lane, "chart-marks")}>
          {chips.map(({ index, own, start, end, day }) => {
            const middle = (start + end) / 2;
            return (
              <div key={index} className={lane} style={laneAt(middle)}>
                <span
                  className="absolute right-0 bottom-full mb-3.5 flex"
                  style={{ translate: alongTheEdge(middle) }}
                >
                  <span
                    data-slot="time-series-chart-stretch"
                    data-stretch={index}
                    data-lit={lit?.index === index || undefined}
                    className={stretchChip(lit?.index === index)}
                  >
                    <StretchFace stretch={own} />
                    {dated && <span className="pr-1">{day}</span>}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
});

/** Centred on its days, and by an edge no further out than a chip with a symbol centred on it. */
const alongTheEdge = (x: number) =>
  `clamp(calc(100% - ${MARK.over}px - ${round(x * 100)}cqw), 50%, calc(${round((1 - x) * 100)}cqw + ${MARK.over}px))`;

const round = (value: number) => Math.round(value * 1000) / 1000;

const bracket = "absolute inset-x-0 h-1.5 rounded-t-sm border-x border-t";

/**
 * As wide as its days. Laid out there and not moved by a `translate`, as what stands on a point is: a
 * browser puts the edges of a box it lays out on whole pixels, the same ones in every plot, so the
 * bracket and the lines under it are one line.
 */
const over = (start: number, end: number) => ({
  left: `${round(start * 100)}%`,
  width: `${round((end - start) * 100)}%`,
});

/**
 * The outline of the stretch being read, one for all lanes: the bracket, and legs that run on through
 * the room between the plots (`className`). Each stretch has its own, which comes and goes, so moving
 * on to another one is no jump.
 */
export const StretchOutline = memo(function StretchOutline({
  stretches: { placed, lit },
  first,
  className,
}: {
  stretches: GroupStretches;
  /** Over the first plot it has the bracket. */
  first: boolean;
  className: string;
}): ReactNode {
  const ink = "border-accent forced-colors:border-[Highlight]";
  return placed.map(({ index, start, end }) => (
    <div
      key={index}
      aria-hidden
      data-slot="time-series-chart-outline"
      data-lit={lit?.index === index || undefined}
      className={cn(
        lane,
        className,
        "opacity-0 transition-opacity spring-leave data-lit:opacity-100 data-lit:spring-snap",
      )}
    >
      <span className={cn("absolute inset-y-0 border-x", ink)} style={over(start, end)}>
        {first && <span className={cn(bracket, "-inset-x-px bottom-full", ink)} />}
      </span>
    </div>
  ));
});
