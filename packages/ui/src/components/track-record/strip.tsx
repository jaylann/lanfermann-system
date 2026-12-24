"use client";

import { memo } from "react";

import { MaskedValue } from "@/components/masked/masked-glyphs";
import { forcedCurrent } from "@/internal/chart/forced-colors";
import { pointerFade } from "@/internal/chart/group";
import { lane, laneAt } from "@/internal/chart/lane";
import { Readout } from "@/internal/chart/readout";
import { pct } from "@/internal/chart/row-axis";
import { cn } from "@/lib/cn";

import {
  clearOf,
  type Figure,
  ground,
  groundOfItsOwn,
  looks,
  markPlace,
  perTier,
  place,
  plotBox,
  px,
  shownWhere,
  type Vars,
} from "./figure";
import type { Placed } from "./judge";
import { type Across, acrossCss, BEYOND, type Point, type Row, type Tier } from "./layout";
import type { Read } from "./reading";

const isOver = ({ scale: { unit } }: Tier) => unit === "over";
const isHung = ({ scale: { unit } }: Tier) => unit !== null && unit !== "over";

/**
 * The `translate` of a box whose right end stands at a place along the plot: centred on it, and held
 * within the strip, which is what a row's name and count (`--side`) leave of the figure.
 */
function heldOver(x: Across) {
  const strip = "(100cqw - var(--side))";
  const plot = `(${strip} - var(--left) - var(--right))`;
  const along = ({ at, px }: Point) => `${Math.round(at * 100_000) / 100_000} * ${plot} + ${px}px`;
  const before = `(var(--left) + ${acrossCss(x, along)})`;
  return `clamp(100% - ${before}, 50%, ${strip} - ${before})`;
}

/** The figures of the scale, each over its place, and the unit after the last one. */
export const ScaleRow = memo(function ScaleRow({ figure: { layout } }: { figure: Figure }) {
  const { ticks, tiers, axis, words } = layout;
  return (
    <span
      className="relative block min-h-(--row)"
      style={perTier(layout, "row", (tier) => (isOver(tier) ? "2rem" : "1rem"))}
    >
      {tiers.some(isOver) && (
        <span
          className="absolute top-0 right-0 whitespace-nowrap"
          style={shownWhere(layout, isOver)}
        >
          {words.unit}
        </span>
      )}
      <span className={plotBox}>
        {ticks.map((tick) => (
          <span
            key={tick}
            className={lane}
            style={{
              ...laneAt(axis.at(tick)),
              ...shownWhere(layout, ({ scale }) => scale.ticks.has(tick)),
            }}
          >
            <span
              className={cn(
                "absolute right-0 bottom-0 whitespace-nowrap tabular-nums",
                tick === 0 && "text-fg-body",
              )}
              style={{ translate: heldOver({ at: axis.at(tick), px: 0 }) }}
            >
              {tick === 0 ? words.usual : words.tick(tick)}
            </span>
          </span>
        ))}
        {tiers.some(isHung) && (
          <span
            className={place}
            style={{
              ...shownWhere(layout, isHung),
              ...perTier(layout, "x", ({ scale: { unit } }) =>
                unit === null || unit === "over" ? "0%" : `calc(${acrossCss(unit)} - 100%)`,
              ),
              ...perTier(layout, "y", () => "0%"),
            }}
          >
            <span className="absolute bottom-0 left-full whitespace-nowrap">{words.unit}</span>
          </span>
        )}
      </span>
    </span>
  );
});

/** The marks of one kind on the ground of chance, which is one through all rows. */
export const Strip = memo(function Strip({
  row,
  first,
  last,
  drawIn,
  read,
  active,
  figure,
}: {
  row: Row;
  first: boolean;
  last: boolean;
  drawIn: boolean;
  /** The try that is read and the one that is pointed at elsewhere, where they are of this row. */
  read: Read | null;
  active: string | null;
  figure: Figure;
}) {
  const { layout } = figure;
  const { axis, ground: within, tiers } = layout;
  const reading = row.marks.find(({ key }) => key === read?.key);
  const lit = (key: string) => (read?.shown && read.key === key) || active === key;
  return (
    <span
      className="relative block min-h-(--row) flex-1"
      style={perTier(layout, "row", ({ heights }) => px(heights.get(row.judged.key)!))}
    >
      <span className={plotBox}>
        {/* Opaque, and a px over the line between two rows, so the pieces are one ground. */}
        <span
          className={cn(
            "absolute inset-y-0 rounded-[3px] @min-[42rem]/track:rounded-none",
            first ? "@min-[42rem]/track:rounded-t-[3px]" : "@min-[42rem]/track:-top-px",
            last && "@min-[42rem]/track:rounded-b-[3px]",
            ground,
          )}
          style={{ left: pct(within.from), width: pct(within.to - within.from) }}
        />
        <span
          className={cn(
            // Half a px back by its margin, not by a transform: so it falls on a whole one.
            "absolute inset-y-0 -ml-[0.5px] w-px bg-line forced-colors:bg-[CanvasText]",
            !first && "@min-[42rem]/track:-top-px",
          )}
          style={{ left: pct(axis.at(0)) }}
        />
        {/* The line of the usual stops short of the marks that stand on it. */}
        <span
          className="absolute inset-0"
          style={{ clipPath: `inset(0 ${pct(1 - within.to)} 0 ${pct(within.from)})` }}
        >
          {row.marks
            .filter(({ key }) => tiers.some(({ marks }) => marks.get(key)!.cut > 0))
            .map(({ key }) => (
              <span key={key} className={place} style={markPlace(key, layout)}>
                <span
                  className={cn("absolute right-0 bottom-0 h-(--cut) w-3.5 translate-1/2", ground)}
                  style={perTier(layout, "cut", ({ marks }) => px(marks.get(key)!.cut))}
                />
              </span>
            ))}
        </span>
      </span>
      <span className={cn("absolute inset-0", drawIn && "chart-draw")}>
        {/* Under all marks, so that none of these lies on a dot beside it. */}
        <span className={plotBox}>
          {row.marks.map((one) => {
            const own = groundOfItsOwn(one, layout);
            return (
              own && (
                <span key={one.key} className={place} style={markPlace(one.key, layout)}>
                  <span
                    className={cn(
                      "absolute right-0 bottom-0 translate-1/2 rounded-full",
                      own === "piece"
                        ? cn("size-3.5", ground)
                        : "size-[calc(var(--disc)+4px)] bg-(--surface-below)",
                    )}
                  />
                </span>
              )
            );
          })}
        </span>
        <span className={plotBox}>
          {row.marks.map((one) => (
            <span
              key={one.key}
              className={cn(
                place,
                "transition-[translate] spring-glide motion-reduce:transition-none",
                "has-data-current:z-10",
              )}
              style={markPlace(one.key, layout)}
            >
              <Mark
                one={one}
                current={lit(one.key)}
                className="absolute right-0 bottom-0 translate-1/2"
              />
            </span>
          ))}
        </span>
        <Beyond tries={row.below} side="left" read={read} lit={lit} figure={figure} />
        <Beyond tries={row.above} side="right" read={read} lit={lit} figure={figure} />
      </span>
      {read && reading && (
        <span className={cn(plotBox, "pointer-events-none z-20")}>
          <span
            key={read.entry}
            className={cn(
              place,
              "transition-[translate] spring-glide motion-reduce:transition-none",
            )}
            style={{
              ...markPlace(reading.key, layout),
              ...clearOf(row, reading.key, layout),
              ...perTier(layout, "over", ({ marks }) => heldOver(marks.get(reading.key)!.x)),
            }}
          >
            <Sheet one={reading} translate="var(--over)" read={read} figure={figure} />
          </span>
        </span>
      )}
    </span>
  );
});

/** A try's mark. Solid is final, a ring can't be judged, a dashed one is still open. */
function Mark({
  one: { key, outcome },
  current,
  className,
}: {
  one: Placed;
  current: boolean;
  className?: string;
}) {
  return (
    <span
      data-try={key}
      data-outcome={outcome}
      data-current={current || undefined}
      className={cn(
        "block shrink-0 rounded-full",
        "transition-[scale,opacity] spring-seat in-data-live:starting:opacity-0 in-data-live:motion-safe:starting:scale-50",
        looks[outcome],
        "data-current:outline-[1.5px] data-current:outline-offset-[1.5px] data-current:outline-fg data-current:outline-solid",
        forcedCurrent,
        className,
      )}
    />
  );
}

/** The sign of a broken axis: what follows is much further on. */
const Break = () => (
  <span className="flex gap-[3px]">
    {[0, 1].map((at) => (
      <span
        key={at}
        className="block h-2.5 w-0.5 rotate-20 rounded-full bg-fg-muted forced-colors:bg-[CanvasText]"
      />
    ))}
  </span>
);

/** What lies far beyond the scale: behind a break at its end, each with its figure. */
function Beyond({
  tries,
  side,
  read,
  lit,
  figure,
}: {
  tries: readonly Placed[];
  side: "left" | "right";
  read: Read | null;
  lit: (key: string) => boolean;
  figure: Figure;
}) {
  const { masked, signed, layout } = figure;
  if (tries.length === 0) return null;
  return (
    <span
      className={cn(
        "absolute inset-y-0 flex flex-col justify-center",
        side === "right" ? "right-0 items-end" : "left-0 items-start",
      )}
    >
      {tries.map((one, index) => (
        <span
          key={one.key}
          className={cn(
            "relative flex h-[22px] items-center gap-2",
            side === "left" && "flex-row-reverse",
            read?.key === one.key && "z-20",
          )}
        >
          <Break />
          <Mark one={one} current={lit(one.key)} />
          <span
            className="translate-y-px text-sm text-fg-muted tabular-nums"
            style={shownWhere(layout, ({ figures }) => figures)}
          >
            {masked ? <MaskedValue unit={masked.value} /> : signed(one)}
          </span>
          {/* It ends where the strip does, so that a long one has the room on a phone too. */}
          {read?.key === one.key && (
            <span
              className={cn(
                "pointer-events-none absolute bottom-1/2",
                side === "right" ? "right-0" : "left-0",
              )}
              // Clear of the other one as well, where there are two.
              style={
                {
                  "--up": px(6 + index * BEYOND.height),
                  "--down": px(6 + (tries.length - 1 - index) * BEYOND.height),
                } as Vars
              }
            >
              <Sheet
                one={one}
                translate={side === "right" ? "0" : "100%"}
                read={read}
                figure={figure}
              />
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

/**
 * What the try that is read is and what it brought. It hangs over its mark, and on a phone, where the
 * row's name stands over the marks, under it.
 */
function Sheet({
  one,
  translate,
  read,
  figure: { words, amount, masked, date, ownRange },
}: {
  one: Placed;
  /** Moves it along the strip, its right end from its mark. */
  translate: string;
  read: Read;
  figure: Figure;
}) {
  const day = date(one);
  const range = ownRange(one);
  const plain = { color: "transparent", mark: "none" } as const;
  return (
    <span
      data-shown={read.shown || undefined}
      className={cn(
        "absolute right-0 block w-max",
        pointerFade,
        "top-[calc(100%+var(--down)+8px)] @min-[42rem]/track:top-auto @min-[42rem]/track:bottom-[calc(var(--up)+8px)]",
      )}
      style={{ translate }}
    >
      <Readout
        // A new one once amounts are hidden, so that none fades out of it.
        key={masked ? "masked" : "open"}
        title={day ? `${one.tried.name} · ${day}` : one.tried.name}
        rows={[
          {
            ...plain,
            key: "value",
            value: amount(one),
            ...(masked && { masked: masked.amount }),
            label: words.outcomes[one.outcome],
          },
          ...(range === undefined
            ? []
            : [{ ...plain, key: "range", value: range, label: words.wouldBeChance }]),
        ]}
        wraps
        swap={one.key}
        way={read.way}
      />
    </span>
  );
}
