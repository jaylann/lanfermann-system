import { type CSSProperties, memo, type ReactNode, useId } from "react";

import { type HeatStep, heatStepColor, type HeatTone } from "@/components/heatmap/heat-scale";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";

import type { WorldMapCountry } from "./types";
import { HEIGHT, type Place, PLACES, WIDTH } from "./world";

/** A country with an amount, as the map draws it. */
export type Counted = {
  step: HeatStep;
  row: WorldMapCountry;
  /** How wide its mark may be for a neighbour's sake, in units (`roomOf`). */
  room: number | null;
};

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

/** The line around what is read or named: the system's highlight in forced colours. */
const LINE = "stroke-fg forced-colors:stroke-[Highlight]";
/**
 * The hairline inside the country that is only named, which always stands in the strongest step.
 * That step is the text colour itself on Indigo and for `neutral`, so the line takes a colour that
 * reads on it, which `tokens.test.ts` checks on every ground.
 */
const HAIRLINE: Record<HeatTone, string> = {
  accent: "stroke-(--lf-on-heat-2) forced-colors:stroke-[Highlight]",
  neutral: "stroke-(--lf-on-heat-neutral-4) forced-colors:stroke-[Highlight]",
};

/**
 * A mark: its colour in a gap of the ground, which parts it from what it lies on. Each is the
 * round end of a line that has no length, as wide as its stroke: how wide that is, and whether the
 * country gets a mark at all, is decided by the map's size (`world-map.css`).
 */
function Mark({
  place: { at, code, side },
  color,
  counted,
  room,
  ring,
}: {
  place: Place;
  color: string;
  counted: Counted;
  /** How wide it may be for a neighbour's sake, in units. */
  room: number | null;
  /** A ring around it: heavy while it is read, a hairline while it is only named. */
  ring?: "read" | "named";
}) {
  const [x, y] = at;
  const disc = { d: `M${x} ${y}h.01`, "data-slot": "world-map-mark" };
  const pointed = { ...disc, "data-code": code, "data-step": counted.step };
  return (
    <g style={{ "--side": side.toFixed(2), "--room": room ?? undefined } as CSSProperties}>
      {ring && (
        <path
          {...disc}
          data-part="ring"
          data-named={ring === "named" || undefined}
          className={cn("pointer-events-none", LINE)}
        />
      )}
      <path {...pointed} className="stroke-(--map-edge)" />
      <path {...pointed} data-part="face" stroke={color} />
    </g>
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
  /** The countries with an amount. */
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
      className="stroke-(--map-edge)"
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
    <g data-slot="world-map-marks">
      {/* The one with the most is drawn last, on top where several lie close together. */}
      {order.toReversed().map((code) => {
        const place = PLACES.get(code);
        const found = counted.get(code);
        if (!place?.small || !found) return null;
        return (
          <g
            key={code}
            className={cn(drawIn && "chart-cell-in", pressable && "cursor-pointer")}
            style={drawIn ? comesIn(place.at[0]) : undefined}
          >
            <Linked row={found.row}>
              <Mark
                place={place}
                counted={found}
                room={found.room}
                color={heatStepColor(found.step, tone)}
              />
            </Linked>
          </g>
        );
      })}
    </g>
  );
});

type Read = {
  place: Place;
  color: string;
  tone: HeatTone;
  /** Whether it is only named by the line above and not being read: its line is quieter then. */
  named: boolean;
};

/** The map and all that a line at its edge may reach, which a mask has to cover. */
const ALL = { x: -99, y: -99, width: WIDTH + 198, height: HEIGHT + 198 };

/**
 * The line around a country. While it is read, the line stands outside its shape in a gap of the
 * ground, as the ring around a cell of a `HeatGrid` does, and over the marks of its neighbours, so
 * it is whole. While it is only named, that is all the time, a hairline runs inside its border
 * instead, under the marks, and only a wider gap stands outside: on a small map 2px more would
 * hide the neighbours.
 */
export function ReadOutline({ place: { d, side }, color, tone, named }: Read) {
  const cut = useId();
  if (d === undefined) return null;
  const only = `url(#${cut})`;
  return (
    <g
      data-slot="world-map-reading"
      data-named={named || undefined}
      style={{ "--side": side.toFixed(2) } as CSSProperties}
      fill="none"
      strokeLinejoin="round"
      className="pointer-events-none"
    >
      {named ? (
        <>
          <clipPath id={cut}>
            <path d={d} />
          </clipPath>
          <path d={d} strokeWidth={1.5} className="stroke-(--map-edge)" />
          {/* Half of the line is outside the shape and cut off (its width: `world-map.css`). */}
          <path
            d={d}
            fill={color}
            data-part="hairline"
            clipPath={only}
            className={HAIRLINE[tone]}
          />
        </>
      ) : (
        // Half of both is inside the shape and cut off, so a mark that lies there still shows. By a
        // mask, which cuts them together: a clip cuts each, and the line's edge greys the gap.
        <>
          <mask id={cut} maskUnits="userSpaceOnUse" {...ALL}>
            <rect {...ALL} fill="white" />
            <path d={d} fill="black" />
          </mask>
          <g mask={only}>
            <path d={d} strokeWidth={5} className={LINE} />
            <path d={d} strokeWidth={2} className="stroke-(--map-edge)" />
          </g>
        </>
      )}
    </g>
  );
}

/**
 * The mark of the country being read, over all others and in a ring. It is the country's link or
 * key as well, so where marks cover one another a press is on the one that is named.
 */
export function ReadMark({
  place,
  color,
  named,
  counted,
  pressable,
}: Omit<Read, "tone"> & { counted: Counted; pressable: boolean }) {
  if (!place.small) return null;
  return (
    <g className={cn(pressable && "cursor-pointer")}>
      <Linked row={counted.row}>
        <Mark
          place={place}
          counted={counted}
          room={named ? counted.room : null}
          color={color}
          ring={named ? "named" : "read"}
        />
      </Linked>
    </g>
  );
}
