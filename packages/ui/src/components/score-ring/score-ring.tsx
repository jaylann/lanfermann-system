"use client";

import { Meter as MeterPrimitive } from "@base-ui/react/meter";
import type { ComponentProps, ReactNode } from "react";

import { StatChange } from "@/components/stat/stat";
import { type Band, bandOf, type BandTone, lighthouseBands } from "@/lib/bands";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { ringLetters } from "./ring-word";
import { goodWay, scoreChange, type ScoreRingChange } from "./score-change";

export type ScoreRingProps = Omit<ComponentProps<"div">, "children"> & {
  /**
   * The score, from `min` to `max` (0 to 100 unless said). `null` where it was not measured:
   * the ring is then dashed and empty, and says so instead of showing a 0 nobody scored.
   */
  value: number | null;
  /**
   * What was scored, a word or two under the ring: „Performance“, „Barrierefreiheit“. A word
   * longer than the ring's column is hyphenated where the page names its language (`lang`),
   * and broken anywhere only where it does not.
   */
  label: ReactNode;
  /** `md` (the default), for a row of scores at the head of a page; `sm` in a card or a pane. */
  size?: "sm" | "md";
  /**
   * What the score means by the range it falls in, which gives the ring its tone (`Band`).
   * Lighthouse's unless given: good from 90, needs work from 50, poor below.
   */
  bands?: readonly Band[];
  /**
   * What stands in the ring where there is no score, in the place of „k. A.“: „offen“, or „läuft
   * noch“, each word on a line of its own. The small ring takes a word of about seven letters or two
   * of five („offen“, “loading”), the large one a word of nine or two of eight („unbekannt“); what
   * lacks a few pixels is set in smaller letters. A word without room stands under the label, and
   * the ring says „k. A.“. Assistive tech hears it in the place of „Nicht gemessen“. A sentence is a
   * `reason`. Not shown beside a score.
   */
  missing?: string;
  /**
   * Why there is no score, a short sentence under the label of a ring without a value: „Die
   * Seite hat nicht geantwortet.“ Not shown beside a score.
   */
  reason?: ReactNode;
  /**
   * The earlier score this one is held against, `{ from: 69 }`: under the ring stand an arrow and
   * the points between the two, „+5“, 0 where nothing moved. Whether that is good news is read
   * from the `bands`, and it is the change's tone alone: a poor score that rose is a red ring over
   * a green „+17“. Without an earlier score (`from: null`) or without a score there is none.
   *
   * What a row of rings is held against, and that these are points, the page says once over the
   * row: „Punkte seit der Prüfung davor“.
   *
   * A ring without a change keeps the line free beside one that has one, so the labels stay on
   * one line. For that the rings are the direct children of one row; a grid or a row that wraps
   * counts as one, all its lines together. Rings that each stand in an element of their own (a
   * list's items) know nothing of each other, and there a label without a change stands higher.
   */
  change?: ScoreRingChange;
  /** 0 unless given. */
  min?: number;
  /** 100 unless given. */
  max?: number;
};

/** The ring is drawn on a box of 100 by 100 and scaled; its line is `stroke` of those wide. */
const sizes = {
  sm: { box: "size-12", px: 48, stroke: 9, value: "text-base" },
  md: { box: "size-18", px: 72, stroke: 8, value: "text-xl" },
} as const;

/** From the middle of an empty ring to its line, which is half as thick as a score's, in px. */
const roomIn = ({ px, stroke }: (typeof sizes)["sm" | "md"]) =>
  ((50 - stroke / 2 - stroke / 4) * px) / 100;

const arcTone: Record<BandTone, string> = {
  success: "text-success-solid",
  warning: "text-warning-solid",
  danger: "text-danger-solid",
  neutral: "text-fg",
};

/** The ring's track, its arc and what stands in its middle. */
function Ring({
  size,
  fraction,
  tone,
  children,
}: {
  size: "sm" | "md";
  /** How far the arc goes round, from 0 to 1; `null` draws the dashed ring of no score. */
  fraction: number | null;
  tone: BandTone;
  children: ReactNode;
}) {
  const { box, stroke, value } = sizes[size];
  const radius = 50 - stroke / 2;
  return (
    <span data-slot="score-ring-ring" className={cn("relative block shrink-0", box)}>
      <svg viewBox="0 0 100 100" aria-hidden className="block size-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth={fraction === null ? stroke / 2 : stroke}
          // Not measured: a dashed line, which a forced-colours page keeps as well.
          strokeDasharray={fraction === null ? "1 7" : undefined}
          strokeLinecap="round"
          className={cn(
            "forced-colors:stroke-[GrayText]",
            // The dashes are all there is of an empty ring: in the muted ink, not the trough's.
            // In forced colours the track and the arc are both ink: the track is a thin line
            // there, so the arc still reads as the part of it that is filled.
            fraction === null
              ? "stroke-fg-muted/50"
              : "stroke-trough forced-colors:[stroke-width:2px]",
          )}
          {...(fraction === null ? { pathLength: 96 } : {})}
        />
        {fraction !== null && fraction > 0 && (
          <circle
            data-slot="score-ring-arc"
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeLinecap="round"
            // The path is 100 long, so the dash is the score's share of it.
            pathLength={100}
            strokeDasharray={`${Math.min(1, fraction) * 100} 100`}
            className={cn(arcTone[tone], "forced-colors:text-[CanvasText]")}
          />
        )}
      </svg>
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center font-medium tabular-nums",
          value,
        )}
      >
        {children}
      </span>
    </span>
  );
}

const root = "flex min-w-0 flex-col items-center gap-2 text-center";
const labelClass = "max-w-full text-sm break-words hyphens-auto text-fg-body";

/**
 * A score as a ring: how much of a hundred, in the tone of the band it falls in, with the
 * number in the middle and what was scored under it. For the few scores a page is about (the
 * four of a Lighthouse report), in a row; in a table the number alone, banded, says the same
 * (`bands` on a `DatabaseView`'s number property).
 *
 * The tone only repeats what the number says: assistive tech hears the number and the band's
 * word („74, Mittel“), and the ring is a meter to it. A score that was not measured is `null`,
 * never 0. How it moved against an earlier score is its `change`, heard with the score in one
 * sentence („74, Mittel, um 5 Punkte gestiegen“). Read, not operated: flat, and it stands still.
 */
export function ScoreRing({
  value,
  label,
  size = "md",
  bands = lighthouseBands,
  missing,
  reason,
  change,
  min = 0,
  max = 100,
  className,
  ...props
}: ScoreRingProps) {
  const { tag, messages } = useLocale();
  if (value === null || Number.isNaN(value)) {
    const letters = missing ? ringLetters(missing, roomIn(sizes[size])) : null;
    return (
      <div
        data-slot="score-ring"
        data-size={size}
        data-empty=""
        className={cn(root, className)}
        {...props}
      >
        <Ring size={size} fraction={null} tone="neutral">
          <span
            aria-hidden
            className={cn("font-normal text-fg-muted", letters ? ["w-min", letters] : "text-sm")}
          >
            {letters ? missing : messages.scoreRing.none}
          </span>
        </Ring>
        <span data-slot="score-ring-label" className={labelClass}>
          {label}
          <span className="sr-only">{`: ${missing || messages.scoreRing.notMeasured}`}</span>
        </span>
        {missing && !letters && (
          // Heard with the label.
          <span
            aria-hidden
            data-slot="score-ring-missing"
            className="max-w-full text-sm break-words hyphens-auto text-fg-muted"
          >
            {missing}
          </span>
        )}
        {reason !== undefined && (
          <span data-slot="score-ring-reason" className="max-w-full text-sm text-fg-muted">
            {reason}
          </span>
        )}
      </div>
    );
  }
  const band = bandOf(value, bands);
  const tone = band?.tone ?? "neutral";
  const word = band && tone !== "neutral" ? (band.label ?? messages.bands[tone]) : undefined;
  const whole = { locale: tag, maximumFractionDigits: 0 };
  const written = formatNumber(value, whole);
  const said = word ? [written, word] : [written];
  const move = scoreChange(value, change, goodWay(bands, min, max));
  if (move) {
    const points = formatNumber(Math.abs(move.points), whole);
    const isSingle = points === formatNumber(1, whole);
    said.push(messages.scoreRing.change(move.trend, points, isSingle));
  }
  return (
    <MeterPrimitive.Root
      data-slot="score-ring"
      data-size={size}
      data-tone={tone}
      value={value}
      min={min}
      max={max}
      locale={tag}
      aria-valuetext={said.join(", ")}
      className={cn(root, className)}
      {...props}
    >
      <Ring size={size} fraction={max > min ? (value - min) / (max - min) : 0} tone={tone}>
        <span aria-hidden className="text-fg">
          {written}
        </span>
      </Ring>
      {move && (
        // The meter's own words say it, so assistive tech skips what the eye reads.
        <span aria-hidden data-slot="score-ring-change" className="-mt-1">
          <StatChange
            render={<span />}
            trend={move.trend}
            tone={move.tone}
            className="flex-nowrap whitespace-nowrap"
          >
            {formatNumber(move.points, { ...whole, signDisplay: "exceptZero" })}
          </StatChange>
        </span>
      )}
      <MeterPrimitive.Label
        data-slot="score-ring-label"
        className={move ? cn(labelClass, "-mt-1") : labelClass}
      >
        {label}
      </MeterPrimitive.Label>
    </MeterPrimitive.Root>
  );
}
