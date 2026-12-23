import { type ComponentProps, type CSSProperties, memo, type ReactNode, useId } from "react";

import { type HeatStep, heatStepColor, type HeatTone } from "@/components/heatmap/heat-scale";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";

import type { WorldMapCountry } from "./types";
import { HEIGHT, leads, type Place, PLACES, WIDTH } from "./world";

/** A country that says something, as the map draws it: with a text alone in no step of the scale. */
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
const bandOf = ({ at }: Place) => Math.min(BANDS - 1, Math.floor((at[0] / WIDTH) * BANDS));
const bands: Place[][] = Array.from({ length: BANDS }, () => []);
for (const place of PLACES.values()) {
  if (place.d !== undefined) bands[bandOf(place)]?.push(place);
}

/**
 * How a group comes in where it lies, from 0 in the west to 1 in the east, and nothing of it once
 * the map has come in (`comesIn`): what is drawn later stands there at once.
 */
const arrival = (comesIn: boolean, at: number, style?: CSSProperties) => ({
  className: comesIn ? "chart-cell-in" : undefined,
  style: comesIn
    ? ({ ...style, "--chart-cell-at": Math.round(at * 100) / 100 } as CSSProperties)
    : style,
});
const ofBand = (band: number) => (band + 0.5) / BANDS;

/** The line around what is read, and around a mark: the system's highlight in forced colours. */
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
 * country gets a mark at all, is decided by the map's size (`world-map.css`). The ring around it is
 * heavy while the country is read, a hairline while it is only named.
 */
function Mark({
  place: { at, code, side },
  counted: { step, room },
  tone,
  ring,
}: {
  place: Place;
  counted: Counted;
  tone: HeatTone;
  ring?: "read" | "named";
}) {
  const [x, y] = at;
  const disc = { d: `M${x} ${y}h.01`, "data-slot": "world-map-mark" };
  const pointed = { ...disc, "data-code": code, "data-step": step };
  const held = room !== null;
  // While it is read it shows whatever lies around it, which a pointer still reaches.
  const free = held && ring === "read";
  const face = free ? disc : pointed;
  const unfelt = free && "pointer-events-none";
  return (
    <g
      style={
        {
          "--side": side.toFixed(2),
          "--room": free ? undefined : (room ?? undefined),
        } as CSSProperties
      }
    >
      {ring && (
        <path
          {...disc}
          data-part="ring"
          data-named={ring === "named" || undefined}
          className={cn("pointer-events-none", LINE)}
        />
      )}
      <path {...face} className={cn("stroke-(--map-edge)", unfelt)} />
      <path
        {...face}
        data-part="face"
        stroke={heatStepColor(step, tone)}
        className={cn(unfelt) || undefined}
      />
      {held && (
        <path
          {...pointed}
          data-part="place"
          stroke="transparent"
          style={{ "--room": room } as CSSProperties}
        />
      )}
    </g>
  );
}

/**
 * A country that leads somewhere is a real link in the drawing, so a mouse opens it in a new tab
 * and sees its address. Out of the tab order: the keys go through the countries and open one.
 */
function Linked({ row, children }: { row: WorldMapCountry | undefined; children: ReactNode }) {
  if (!row || !leads(row)) return children;
  return renderAs("a", row.render, { href: row.href, children }, { tabIndex: -1 });
}

type Shapes = {
  /** The countries with an amount or a text. */
  counted: ReadonlyMap<string, Counted>;
  tone: HeatTone;
  /** Whether what is drawn comes in now, as it does where the map first shows. */
  comesIn: boolean;
  /** Whether a press on a country that says something does something. */
  pressable: boolean;
};

/**
 * Every outline, apart from what is being read: a pointer over the map redraws the readout and the
 * line around one country, never these.
 */
export const MapCountries = memo(function MapCountries({
  counted,
  tone,
  comesIn,
  pressable,
}: Shapes) {
  return (
    <g
      data-slot="world-map-countries"
      fill={heatStepColor(0, tone)}
      strokeWidth={0.5}
      strokeLinejoin="round"
      // In forced colours one without an amount is the system's ground in an edge of its text colour:
      // in a dark theme the trough of a light page would drown that edge.
      className="stroke-(--map-edge) forced-colors:fill-[Canvas]"
    >
      {bands.map((places, band) => (
        <g key={band} {...arrival(comesIn, ofBand(band))}>
          {places.map(({ code, d }) => {
            const found = counted.get(code);
            return (
              <Linked key={code} row={found?.row}>
                <path
                  d={d}
                  data-code={code}
                  data-step={found?.step}
                  fill={found?.step ? heatStepColor(found.step, tone) : undefined}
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
  comesIn,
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
          <g key={code} {...arrival(comesIn, place.at[0] / WIDTH)}>
            <PlacedMark place={place} counted={found} tone={tone} pressable={pressable} />
          </g>
        );
      })}
    </g>
  );
});

/** A mark as its country's link or key. */
function PlacedMark({ pressable, ...mark }: ComponentProps<typeof Mark> & { pressable: boolean }) {
  return (
    <g className={pressable ? "cursor-pointer" : undefined}>
      <Linked row={mark.counted.row}>
        <Mark {...mark} />
      </Linked>
    </g>
  );
}

/** The map and all that a line at its edge may reach, which a mask has to cover. */
const ALL = { x: -99, y: -99, width: WIDTH + 198, height: HEIGHT + 198 };

/**
 * The line of the country being read, outside its shape in a gap of the ground, as the ring around
 * a cell of a `HeatGrid` is, and over the marks of its neighbours, so it is whole.
 */
export function ReadOutline({ place: { d } }: { place: Place }) {
  const cut = useId();
  if (d === undefined) return null;
  return (
    <g data-slot="world-map-reading" fill="none" className="pointer-events-none">
      {/* Half of both is inside the shape and cut off, so a mark that lies there still shows. By a
          mask, which cuts them together: a clip cuts each, and the line's edge greys the gap. */}
      <mask id={cut} maskUnits="userSpaceOnUse" {...ALL}>
        <rect {...ALL} fill="white" />
        <path d={d} fill="black" />
      </mask>
      <g mask={`url(#${cut})`} strokeLinejoin="round">
        <path d={d} strokeWidth={5} className={LINE} />
        <path d={d} strokeWidth={2} className="stroke-(--map-edge)" />
      </g>
    </g>
  );
}

type Named = {
  place: Place;
  tone: HeatTone;
  comesIn: boolean;
  /**
   * Not shown for now, while another country is read. It stays in the page, so it comes in with its
   * part of the world whatever the pointer did meanwhile.
   */
  hidden: boolean;
};

/**
 * What marks the country the line above names, all the time: a hairline inside its border, under the
 * marks, and only a wider gap outside, since on a small map 2px more would hide the neighbours. While
 * that country is read it keeps both, so its line never says less than at rest: on Indigo the line
 * outside is as light as the neighbours.
 */
export function NamedOutline({ place, color, tone, comesIn, hidden }: Named & { color: string }) {
  const cut = useId();
  const { d, side } = place;
  if (d === undefined) return null;
  const coming = arrival(comesIn, ofBand(bandOf(place)), {
    "--side": side.toFixed(2),
  } as CSSProperties);
  return (
    <g
      data-slot="world-map-named"
      style={coming.style}
      fill="none"
      strokeLinejoin="round"
      className={cn("pointer-events-none", coming.className, hidden && "invisible")}
    >
      <clipPath id={cut}>
        <path d={d} />
      </clipPath>
      <path d={d} strokeWidth={1.5} className="stroke-(--map-edge)" />
      {/* Half of the line is outside the shape and cut off (its width: `world-map.css`). The fill
          covers the gap's inner half where the line is thinner; not while the country comes in,
          which it would then do ahead of its neighbours, drawn twice. */}
      <path
        d={d}
        fill={comesIn ? undefined : color}
        data-part="hairline"
        clipPath={`url(#${cut})`}
        className={HAIRLINE[tone]}
      />
    </g>
  );
}

/** The same for a country that has a mark: the mark over all others, in a hairline of a ring. */
export function NamedMark({
  place,
  counted,
  tone,
  comesIn,
  hidden,
  pressable,
}: Named & { counted: Counted; pressable: boolean }) {
  if (!place.small) return null;
  const coming = arrival(comesIn, place.at[0] / WIDTH);
  return (
    <g
      data-slot="world-map-named"
      style={coming.style}
      className={cn(coming.className, hidden && "invisible")}
    >
      <PlacedMark place={place} counted={counted} tone={tone} pressable={pressable} ring="named" />
    </g>
  );
}

/**
 * The mark of the country being read, over all others and in a ring. It is the country's link or
 * key as well, so where marks cover one another a press is on the one that is named.
 */
export function ReadMark(props: {
  place: Place;
  counted: Counted;
  tone: HeatTone;
  pressable: boolean;
}) {
  return props.place.small ? <PlacedMark {...props} ring="read" /> : null;
}
