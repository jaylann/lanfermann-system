import { cn } from "@/lib/cn";

import { forcedBetween, forcedStroke } from "./forced-colors";
import {
  type Direction,
  type UsualBetter,
  type UsualColors,
  usualPaint,
  type UsualShape,
} from "./usual";

/** A line's stroke, whatever the box it is drawn in is stretched to. */
const line = {
  fill: "none",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  vectorEffect: "non-scaling-stroke",
} as const;

/** The grey of all that is as usual: the level, and the line where chance explains it. */
export const usualInk = "stroke-line";

/** Dots as long as the gaps between them, whatever the stroke: its round caps add one to a dash. */
export const dotted = (stroke: number) => `${stroke / 2} ${stroke * 2.5}`;

/**
 * The marks of a line against its usual level (`usualShape`), in the order they lie on each other:
 * the ground of chance, the areas in colour, the level, the line. They go into an `<svg>`, or a
 * `<g>` of one, whose own units are the box of `SIZE` by `SIZE`.
 *
 * In forced colours the line is the system's text colour where it stands out and its grey where it
 * is as usual. Which side of the level it is on says the direction.
 */
export function UsualMarks({
  shape,
  stroke = 1.5,
  better,
  colors,
}: {
  shape: UsualShape;
  /** The width of the lines, in px. */
  stroke?: number;
  better?: UsualBetter;
  colors?: UsualColors;
}) {
  const paint = (direction: Direction) => usualPaint(direction, better, colors);
  const quiet = cn(usualInk, forcedStroke.quiet);
  return (
    <g {...line} strokeWidth={stroke}>
      <path d={shape.ground} stroke="none" className={cn("fill-chance", forcedBetween.quiet)} />
      {shape.stretches.map(({ index, direction, area }) => (
        <path
          key={index}
          d={area}
          stroke="none"
          className={forcedBetween.text}
          style={{ fill: paint(direction).fill }}
        />
      ))}
      <path d={shape.usual + shape.quiet} {...line} className={quiet} />
      {shape.quietOpen && (
        <path d={shape.quietOpen} {...line} strokeDasharray={dotted(stroke)} className={quiet} />
      )}
      {shape.stretches.map(({ index, direction, line: solid, open }) => (
        <g key={index} className={forcedStroke.text} style={{ stroke: paint(direction).ink }}>
          <path d={solid} {...line} />
          {open && <path d={open} {...line} strokeDasharray={dotted(stroke)} />}
        </g>
      ))}
    </g>
  );
}
