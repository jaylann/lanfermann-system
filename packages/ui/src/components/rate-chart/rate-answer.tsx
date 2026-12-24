import type { ReactNode } from "react";

import type { MaskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import type { Verdict } from "@/internal/chart/chance";
import { forcedBox, forcedChance, forcedRule, forcedStroke } from "@/internal/chart/forced-colors";
import {
  type Direction,
  type UsualBetter,
  type UsualColors,
  usualPaint,
} from "@/internal/chart/usual";
import { cn } from "@/lib/cn";

import { type Course, directionOf, says } from "./rate-reading";
import { RateRing } from "./rate-ring";

/** The words of the answer. */
export type RateAnswerWords = Record<Verdict | "usual" | "counting", string>;

/** A level beside the usual, and its name (`target`). */
export type RateTarget = { value: number; label: string };

/**
 * The line of a `target`, in the plot and before its name: nearly in ink, as the usual beside it is the
 * grey one, also in forced colours; and not all of it, or on a dark ground it is louder than the course.
 */
export const targetLine = cn("h-px bg-fg/80", forcedBox.text);

/**
 * The answer in words, which is the chart's legend as well: how many stretches of each kind, after
 * the mark they are drawn with. It names exactly what is drawn: nothing here that is not there.
 */
export function RateAnswer({
  course: { stretches, usual },
  target,
  better,
  colors,
  words,
  write,
  masked,
  hidden,
}: {
  course: Course;
  target: RateTarget | undefined;
  better: UsualBetter;
  colors: UsualColors;
  words: RateAnswerWords;
  write: (share: number) => string;
  masked: MaskUnit | undefined;
  /** What assistive tech hears in the place of a masked share. */
  hidden: string;
}) {
  const running = stretches.filter((one) => one.open && says(one));
  // What is still being counted has no verdict yet.
  const count = (verdict: Verdict) =>
    stretches.filter((one) => one.verdict === verdict && !running.includes(one)).length;
  const inkOf = (direction: Direction) => usualPaint(direction, better, colors).ink;
  // Each as it stands in the plot: a crest and a dip with their dots, told apart without their
  // colours too, which on Indigo and in forced colours are one; and the quiet line on its ground.
  const wave = (direction: Direction) => (
    <svg
      viewBox="0 0 16 10"
      className={cn("h-2.5 w-4", direction === "less" && "-scale-y-100", forcedStroke.text)}
      style={{ stroke: inkOf(direction) }}
    >
      <path d="M1 8.5C4.5 8.5 5 3 8 3S11.5 8.5 15 8.5" fill="none" strokeWidth={1.75} />
      {/* A line of no length with a round end: one paint for both. */}
      <path d="M8 3h0" strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
  // In colour where all of them stand clearly on one side, as they are drawn.
  const sides = new Set(running.map(directionOf));
  const [side] = sides.size === 1 ? sides : [];
  const shareOf = (share: number) =>
    masked ? (
      <>
        <MaskedValue unit={masked} />
        <span className="sr-only">{hidden}</span>
      </>
    ) : (
      write(share)
    );
  const items: { key: string; glyph?: ReactNode; figure: ReactNode; label: string }[] = [
    { key: "above", glyph: wave("more"), figure: count("above"), label: words.above },
    { key: "below", glyph: wave("less"), figure: count("below"), label: words.below },
    {
      key: "within",
      glyph: (
        <span className={cn("grid h-3 w-4 rounded-[3px] bg-chance", forcedChance)}>
          <svg viewBox="0 0 16 12" className={cn("stroke-fg-muted", forcedStroke.text)}>
            <path d="M0 7.5C3 7.5 3.5 4 6.5 4S11 8 16 7" fill="none" strokeWidth={1.5} />
          </svg>
        </span>
      ),
      figure: count("within"),
      label: words.within,
    },
    {
      key: "usual",
      glyph: <span className={cn("h-px w-full bg-line", forcedRule)} />,
      figure: shareOf(usual!),
      label: words.usual,
    },
    ...(target
      ? [
          {
            key: "target",
            glyph: <span className={cn("w-full", targetLine)} />,
            figure: shareOf(target.value),
            label: target.label,
          },
        ]
      : []),
    {
      key: "counting",
      glyph: <RateRing dashed tone={side ? inkOf(side) : undefined} className="fill-none" />,
      figure: running.length,
      label: words.counting,
    },
    {
      key: "few",
      glyph: <RateRing className="fill-none" />,
      figure: count("few"),
      label: words.few,
    },
    // Nothing is drawn where nobody knows, so no mark stands before it.
    { key: "unknown", figure: count("unknown"), label: words.unknown },
  ];
  return (
    <ul
      data-slot="rate-chart-answer"
      className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm leading-5 text-fg-body"
    >
      {items
        .filter(({ figure }) => figure !== 0)
        .map(({ key, glyph, figure, label }) => (
          <li key={key} className="flex min-w-0 items-start gap-1.5">
            {glyph && (
              <span aria-hidden className="grid h-5 w-4 shrink-0 place-items-center">
                {glyph}
              </span>
            )}
            <span className="min-w-0 wrap-break-word">
              <span className="font-medium text-fg tabular-nums">{figure} </span>
              {label}
            </span>
          </li>
        ))}
    </ul>
  );
}
