import { type ComponentProps, type CSSProperties, memo, type ReactNode } from "react";

import { type HeatStep, heatStepColor, type HeatTone } from "@/components/heatmap/heat-scale";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";

import type { WorldMapCountry } from "./types";
import { type Place, PLACES, WIDTH } from "./world";

/** A country with an amount, as the map draws it. */
export type Counted = { step: HeatStep; row: WorldMapCountry };

/**
 * The countries in bands from west to east, each a group that comes in by itself where the map
 * first shows: twelve animations and not one per country. A country keeps its band whatever its
 * amount, so new figures only change its colour.
 */
const BANDS = 12;
const bands: Place[][] = Array.from({ length: BANDS }, () => []);
for (const place of PLACES.values()) {
  if (place.d === undefined) continue;
  bands[Math.min(BANDS - 1, Math.floor((place.at[0] / WIDTH) * BANDS))]?.push(place);
}

const comesIn = (x: number): CSSProperties =>
  ({ "--chart-cell-at": Math.round((x / WIDTH) * 100) / 100 }) as CSSProperties;

/** What a stroke needs to keep its width in px at any size of the map and in any frame. */
const FIXED = "[&_path]:[vector-effect:non-scaling-stroke]";

/** The line around what is being read: the system's highlight in forced colours. */
const READING = "stroke-fg forced-colors:stroke-[Highlight]";

/**
 * A disc at a place, `more` px wider than a mark (`--map-mark`): the round end of a line that has
 * no length, so it is as large on a phone as on a wide page.
 */
function Disc({
  at: [x, y],
  more = 0,
  ...props
}: { at: Place["at"]; more?: number } & ComponentProps<"path">) {
  return (
    <path
      d={`M${x} ${y}h.01`}
      style={{ strokeWidth: more ? `calc(var(--map-mark) + ${more}px)` : "var(--map-mark)" }}
      {...props}
    />
  );
}

/** A mark: its colour in a gap of the ground, which parts it from what it lies on. */
function Mark({
  place,
  color,
  counted,
}: {
  place: Place;
  color: string;
  /** Left out on the ring around a mark, which nothing points at. */
  counted?: Counted;
}) {
  const named = counted && { "data-code": place.code, "data-step": counted.step };
  return (
    <>
      <Disc at={place.at} more={2.5} {...named} className="stroke-(--map-edge)" />
      <Disc at={place.at} {...named} stroke={color} />
    </>
  );
}

/**
 * A country that leads somewhere is a real link in the drawing, so a mouse opens it in a new tab
 * and sees its address. Out of the tab order: the keys go through the countries and open one.
 */
function Linked({ row, children }: { row: WorldMapCountry | undefined; children: ReactNode }) {
  if (!row?.href && !row?.render) return children;
  return renderAs("a", row.render, { href: row.href, children }, { tabIndex: -1 });
}

type Shapes = {
  counted: ReadonlyMap<string, Counted>;
  tone: HeatTone;
  drawIn: boolean;
  /** Whether a press on a country with an amount does something. */
  pressable: boolean;
};

/**
 * Every outline, apart from what is being read: a pointer over the map redraws the readout and the
 * line around one country, never these.
 */
export const MapCountries = memo(function MapCountries({
  counted,
  tone,
  drawIn,
  pressable,
}: Shapes) {
  return (
    <g
      data-slot="world-map-countries"
      fill={heatStepColor(0, tone)}
      strokeWidth={0.5}
      strokeLinejoin="round"
      className={cn("stroke-(--map-edge)", FIXED)}
    >
      {bands.map((places, band) => (
        <g
          key={band}
          className={drawIn ? "chart-cell-in" : undefined}
          style={drawIn ? comesIn(((band + 0.5) / BANDS) * WIDTH) : undefined}
        >
          {places.map(({ code, d }) => {
            const found = counted.get(code);
            return (
              <Linked key={code} row={found?.row}>
                <path
                  d={d}
                  data-code={code}
                  data-step={found?.step}
                  fill={found && heatStepColor(found.step, tone)}
                  className={found && pressable ? "cursor-pointer" : undefined}
                />
              </Linked>
            );
          })}
        </g>
      ))}
    </g>
  );
});

/** The marks of the small countries, over the outlines; `order` has the one with the most first. */
export const MapMarks = memo(function MapMarks({
  counted,
  order,
  tone,
  drawIn,
  pressable,
}: Shapes & { order: readonly string[] }) {
  return (
    <g data-slot="world-map-marks" fill="none" strokeLinecap="round" className={FIXED}>
      {/* The one with the most is drawn last, on top where several lie close together. */}
      {order.toReversed().map((code) => {
        const place = PLACES.get(code);
        const found = counted.get(code);
        if (!place?.marked || !found) return null;
        return (
          <g
            key={code}
            className={cn(drawIn && "chart-cell-in", pressable && "cursor-pointer")}
            style={drawIn ? comesIn(place.at[0]) : undefined}
          >
            <Linked row={found.row}>
              <Mark place={place} counted={found} color={heatStepColor(found.step, tone)} />
            </Linked>
          </g>
        );
      })}
    </g>
  );
});

/**
 * The line around the country being read, outside its shape, as the ring around a cell of a
 * `HeatGrid` is: the shape is drawn once more over its own line, so a small one keeps its colour.
 * It stands under the marks, which lie on the country too.
 */
export function ReadOutline({ place: { d }, color }: { place: Place; color: string }) {
  if (d === undefined) return null;
  return (
    <g
      data-slot="world-map-reading"
      fill="none"
      strokeLinejoin="round"
      className={cn("pointer-events-none", FIXED)}
    >
      <path d={d} strokeWidth={5} className={READING} />
      <path d={d} strokeWidth={2} className="stroke-(--map-edge)" />
      <path d={d} fill={color} />
    </g>
  );
}

/** The ring around the mark being read. */
export function ReadMark({ place, color }: { place: Place; color: string }) {
  if (!place.marked) return null;
  return (
    <g strokeLinecap="round" className={cn("pointer-events-none", FIXED)}>
      <Disc at={place.at} more={5.5} className={READING} />
      <Mark place={place} color={color} />
    </g>
  );
}
