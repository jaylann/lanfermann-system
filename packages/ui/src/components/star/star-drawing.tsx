"use client";

import { type CSSProperties, type ReactNode, type SVGProps, useId } from "react";

import { forcedInk } from "@/internal/forced-colors";
import { cn } from "@/lib/cn";

import { GRID, lip, outline } from "./star-shape";
import {
  begunWidth,
  clamp,
  extent,
  flatWidth,
  gapFor,
  short,
  sizeOf,
  type StarLines,
  starPlaces,
  type StarsGiven,
} from "./star-value";

/** The colour of the given stars. */
export const starTones = {
  neutral: "text-fg-body",
  muted: "text-fg-muted",
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
} as const;
export type StarTone = keyof typeof starTones;

/** Light, shade and edges are gone in forced colours: a given star is full, another one an outline. */
const lit = "forced-colors:hidden";
/** That outline has an icon's line. The given star has it too, or it would be the smaller one. */
const flatLine = "forced-colors:stroke-current forced-colors:[stroke-width:75]";

/** What a star of 14px takes, on its way to what one of 48 does: a small one needs a clearer light. */
const eased = (small: number, large: number, size: number) =>
  small + (large - small) * clamp((size - 14) / (48 - 14), 0, 1);

/**
 * A star of `size` px, given and not given. The colours are in `depth.css` (`--depth-star-*`), the
 * widths are here: edges, light and shade are pixels, whatever its size.
 *
 * A given star is cut as a key is: the shade it stands on, the face in its tone with an edge
 * outside it (`body`), a gloss that is its caller's, light along the edges that look up and shade
 * along those that look down (`light`). One that is not given is its `socket`, a hollow let into
 * the ground with the shade of its wall along the upper edges.
 */
function drawStar(size: number) {
  const px = GRID / size;
  const whole = outline(0);
  // Around a star of 20px and less a pixel would be a frame.
  const edge = clamp(size / 40, 0.5, 1);
  const rim = Math.round(px * Math.max(0.75, edge));
  const wall = px * eased(1.9, 3.4, size);
  // Under a small star one step of shade is as soft as two, along its wall two are as soft as four.
  const small = size < 28;
  const shades = small ? [0.5] : [0.8, 0.1];
  const walls = small ? [0.9, 0.4] : [1, 0.72, 0.44, 0.2];
  return {
    body: (
      <>
        {shades.map((spread) => (
          <path
            key={spread}
            d={outline(-px * (edge + spread))}
            transform={`translate(0 ${Math.round(px)})`}
            // Under a small star half the shade, or it blurs its feet.
            fillOpacity={short(Math.min(1, eased(0.5, 1, size) * (small ? 1.6 : 1)))}
            className={cn("fill-(--depth-star-contact)", lit)}
          />
        ))}
        <path
          d={whole}
          // Its outer half is the edge, the face covers the other.
          strokeWidth={Math.round(px * edge * 2)}
          className={cn("fill-current stroke-(--depth-star-edge) [paint-order:stroke]", flatLine)}
        />
      </>
    ),
    whole,
    light: (
      <>
        <path
          d={lip(px * eased(0.8, 1.3, size))}
          fillRule="evenodd"
          className={cn("fill-(--depth-star-hi)", lit)}
        />
        <path
          d={lip(-px * eased(0.6, 1.1, size))}
          fillRule="evenodd"
          className={cn("fill-(--depth-star-lo)", lit)}
        />
      </>
    ),
    socket: (
      <>
        <path
          d={whole}
          style={{ "--star-rim": `${rim}px` } as CSSProperties}
          className={cn(
            "fill-(--depth-star-socket) stroke-(--depth-star-rim) [stroke-width:var(--star-rim)]",
            // Under a pixel wide, it is spread over two where a pixel is one dot, and lost there.
            "not-forced-colors:[@media_(max-resolution:1.4dppx)]:[stroke-width:calc(var(--star-rim)*1.6)]",
            "forced-colors:fill-none",
            flatLine,
          )}
        />
        {walls.map((share) => (
          <path
            key={share}
            // From halfway into the rim's inner half: neither a gap beside it nor a dark rim.
            d={lip(wall * share, rim / 4)}
            fillRule="evenodd"
            fillOpacity={small ? undefined : 0.5}
            className={cn("fill-(--depth-star-socket-shade)", lit)}
          />
        ))}
      </>
    ),
  };
}

/**
 * Kept, elements and all: a list draws hundreds of ratings of one size, and an app has a handful
 * of sizes.
 */
const drawn = new Map<number, ReturnType<typeof drawStar>>();
function starOf(size: number) {
  const known = drawn.get(size);
  if (known) return known;
  if (drawn.size >= 50) drawn.clear();
  const star = drawStar(size);
  drawn.set(size, star);
  return star;
}

/**
 * One star to be painted wherever a line has a corner. Markers and not `<use>`: each of those is
 * a copy of the star in the document, and 600 ratings took a second to show.
 */
function Stamp({ id, children }: { id: string; children: ReactNode }) {
  return (
    <marker id={id} markerUnits="userSpaceOnUse" className="overflow-visible">
      {children}
    </marker>
  );
}

type Place = { x: number; y: number };

/** A star at each place. The line ends where its last star is, and an end is not stamped. */
function Stars({ stamp, at }: { stamp: string; at: Place[] }) {
  if (at.length === 0) return null;
  const mark = `url(#${stamp})`;
  return (
    <path
      d={`M${at.map(({ x, y }) => `${x} ${y}`).join("L")}h0`}
      markerStart={mark}
      markerMid={at.length > 1 ? mark : undefined}
      className="fill-none"
    />
  );
}

/** Room for what lies outside a star's own box: its edge and its shade. */
const ROOM = GRID / 8;

/** The star at a place, from one upright line to another: an `<svg>` shows nothing past its box. */
function Part({
  at,
  stamp,
  from = -ROOM,
  to = GRID + ROOM,
  className,
}: {
  at: Place;
  stamp: string;
  from?: number;
  to?: number;
  className: string;
}) {
  const [x, y] = [short(at.x + from), short(at.y - ROOM)];
  const [width, height] = [short(to - from), GRID + 2 * ROOM];
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox={`${x} ${y} ${width} ${height}`}
      className={className}
    >
      <Stars stamp={stamp} at={[at]} />
    </svg>
  );
}

/** A star that has begun, given up to `cut` of its width. */
function Begun(props: { cut: number; at: Place; given: string; socket: string }) {
  const { cut, at, given, socket } = props;
  return (
    <>
      {/* In forced colours both are one colour: its outline goes on under the fill, without a seam. */}
      <Part at={at} stamp={socket} from={GRID * cut} className="forced-colors:overflow-visible" />
      <Part at={at} stamp={given} to={GRID * cut} className={lit} />
      <Part
        at={at}
        stamp={given}
        to={GRID * flatWidth(cut)}
        className="hidden forced-colors:block"
      />
    </>
  );
}

type StarDrawingProps = Omit<
  SVGProps<SVGSVGElement>,
  "children" | "fill" | "height" | "ref" | "viewBox" | "width"
> &
  StarLines & {
    stars: StarsGiven;
    size?: number;
    gap?: number;
    tone?: StarTone;
    label?: string;
  };

/**
 * The stars, however many, as one drawing. A given star and an empty one are each drawn once and
 * stamped at every place, so a long row is not long markup. Internal: `Star` and `StarRow` are the
 * parts, server-safe as this is their client leaf: it needs ids of its own, and a Server
 * Component's begin again with every request, so a layout that stayed and the page that came would
 * share them. On the client React keeps them apart within one root. Several roots rendered on the
 * server need an `identifierPrefix` each (`Star` says so to its callers).
 */
export function StarDrawing({
  stars: { max, given, whole, begun },
  columns,
  rows,
  size: asked,
  gap: apart,
  tone = "neutral",
  label,
  "aria-label": ariaLabel = label,
  className,
  ...props
}: StarDrawingProps) {
  const size = sizeOf(asked);
  const gap = apart !== undefined && Number.isFinite(apart) ? apart : gapFor(size);
  const id = useId();
  const [givenId, socketId, glossId] = [`${id}given`, `${id}socket`, `${id}gloss`];
  const star = starOf(size);
  const grid = starPlaces(max, { columns, rows });
  const [width, height] = [extent(grid.columns, size, gap), extent(grid.rows, size, gap)];
  /** From px to the grid the stars are drawn on. */
  const units = (px: number) => short((px * GRID) / size);
  const places = grid.places.map(({ column, row }) => ({
    x: units(column * (size + gap)),
    y: units(row * (size + gap)),
  }));
  const beginning = begun > 0 ? places[whole] : undefined;
  const named = Boolean(ariaLabel || props["aria-labelledby"]);
  return (
    <svg
      data-given={given}
      role={named ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={named ? undefined : true}
      width={width}
      height={height}
      viewBox={`0 0 ${units(width)} ${units(height)}`}
      // A row that is read from the right fills from the right.
      className={cn(
        "shrink-0 overflow-visible rtl:-scale-x-100",
        starTones[tone],
        forcedInk,
        className,
      )}
      {...props}
    >
      {given > 0 && (
        <>
          <linearGradient id={glossId} x2="0" y2="1">
            <stop offset="0.04" style={{ stopColor: "var(--depth-star-gloss-top)" }} />
            <stop offset="0.5" style={{ stopColor: "var(--depth-star-gloss-mid)" }} />
            <stop offset="0.9" style={{ stopColor: "var(--depth-star-gloss-foot)" }} />
          </linearGradient>
          <Stamp id={givenId}>
            {star.body}
            <path d={star.whole} fill={`url(#${glossId})`} className={lit} />
            {star.light}
          </Stamp>
        </>
      )}
      {whole < max && <Stamp id={socketId}>{star.socket}</Stamp>}
      <Stars stamp={givenId} at={places.slice(0, whole)} />
      {beginning && (
        <Begun cut={begunWidth(begun, size)} at={beginning} given={givenId} socket={socketId} />
      )}
      <Stars stamp={socketId} at={places.slice(begun > 0 ? whole + 1 : whole)} />
    </svg>
  );
}
