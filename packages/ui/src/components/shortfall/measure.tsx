"use client";

import type { CSSProperties } from "react";

import { Button } from "@/components/button/button";
import type { PlotScale } from "@/internal/chart/plot-aside";
import { swatchShape } from "@/internal/chart/swatch";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { lineCount, textWidth } from "@/internal/text-width";
import { cn } from "@/lib/cn";

import {
  BAR,
  type Block,
  byTier,
  endWith,
  isAhead,
  type Piece,
  pile,
  pushed,
  SMALL,
  standingMeasure,
  sumOf,
  TIERS,
} from "./gap";
import { css, type Place, px, stretch, type Way } from "./shapes";
import { StepList } from "./step-list";
import { type Shared, shared, spanOf, tiered } from "./tiers";
import {
  Amount,
  Brings,
  brought,
  Figure,
  figureWidth,
  GoalMark,
  GoalName,
  isDrawn,
  levelAt,
  litPaint,
  LyingGoalMark,
  Missing,
  missingWidth,
  moves,
  namesOf,
  pickedOf,
  quietPaint,
  ReadsWithin,
  restLine,
  RestText,
  saysMissing,
  slimWidth,
  travels,
  TYPE,
  useEntrance,
  useReading,
  useReadsOver,
  useReadToTheEnd,
  type View,
} from "./view";

/*
 * The measure: the open rest is a line from the last step to the goal, as a measure on a drawing, with
 * its length written at it. The steps are solid and the rest is only a line, so what there is and what
 * is missing differ in matter. One key lists every step.
 */

/** Thinner than this many px a step has no piece of its own: it joins the other small ones. */
const LEAST = 6;
/** What parts two pieces, taken from the later one, so the lit piece ends where its amount does. */
const PIECE_CUT = 2;

const piecePaint = (lit: boolean, read: boolean) =>
  lit ? litPaint : quietPaint(read, "bg-series-muted");

/** A piece as it is drawn in one layout: where on the bar it begins, clear of the one before it, and ends. */
type Drawn = { piece: Piece; from: Place; to: Place };

/** The pieces of one layout; `wide` says how long an amount is at least, in px. */
function drawPieces(
  pieces: readonly Piece[],
  at: (value: number) => Place,
  wide: (amount: number) => number,
): Drawn[] {
  const starts = pushed(pieces, wide, { cut: PIECE_CUT, least: 2 });
  return pieces.map((piece, index) => {
    const from = at(piece.from);
    return { piece, from: { ...from, px: from.px + starts[index]! }, to: at(piece.to) };
  });
}

/**
 * The pieces of the layouts there are. Which steps are too small for one of their own differs, but
 * theirs is one piece all the same, so it moves on with the others when the data changes. They stand in
 * the page in the order of the steps, whatever is picked: an element that changes its place there jumps.
 */
function Pieces({
  view,
  layouts,
  way,
}: {
  view: View;
  layouts: readonly (readonly Drawn[])[];
  way: Way;
}) {
  const place = ({ item: { piece } }: Shared<Drawn>) =>
    piece.key === SMALL ? view.steps.length : view.steps.indexOf(piece.steps[0]!);
  return shared(layouts, ({ piece: { key } }) => ({ id: key, name: key }))
    .sort((one, other) => place(one) - place(other))
    .map(({ key, ...drawn }) => <OnePiece key={key} view={view} drawn={drawn} way={way} />);
}

function OnePiece({
  view,
  drawn: { item, at },
  way,
}: {
  view: View;
  drawn: Omit<Shared<Drawn>, "key">;
  way: Way;
}) {
  const { piece } = item;
  useReadToTheEnd({ key: piece.key });
  const look = tiered(at.map((drawn) => drawn && spanOf(drawn.from, drawn.to, 2)));
  return (
    <span
      data-slot="shortfall-piece"
      data-lit={piece.lit || undefined}
      className={cn(
        "absolute inset-0 shortfall-tiered",
        way === "along" ? "shortfall-stretch-along" : "shortfall-stretch-up",
        moves,
        useEntrance(view, look["data-tiers"]),
        piecePaint(piece.lit, useReading(view)?.key === piece.key),
      )}
      {...look}
      {...useReadsOver(piece)}
    >
      <ReadsWithin at={at.map((drawn) => drawn?.piece)} />
    </span>
  );
}

/** The line of the open rest; dashed where some steps have no known size, so its end is not known. */
function Rest({ view, way, from, to }: { view: View; way: Way; from: Place; to: Place }) {
  const unknown = view.steps.some(({ value }) => value === null);
  return (
    <span
      data-slot="shortfall-rest"
      data-unknown={unknown || undefined}
      className={cn(
        "absolute",
        moves,
        way === "along" ? "inset-x-0 top-1/2 h-px -translate-y-1/2" : "inset-y-0 left-[7px] w-px",
        unknown
          ? "shortfall-dashes text-line forced-colors:text-[CanvasText]"
          : "bg-line forced-colors:bg-[CanvasText]",
      )}
      style={
        {
          clipPath: stretch(from, to, way),
          "--along": way === "along" ? "90deg" : "0deg",
        } as CSSProperties
      }
    />
  );
}

/** What the key to all steps has beside its words: square, chevron and padding. */
const KEY = 64;

/** The least room for the names between the key and what is missing in all. */
const NAMES = 160;

/** What the words in the line have beside theirs: a gap, padding, and a bit of the line on both sides. */
const INLINE = 6 + 24 + 22;

/** About what the key to all steps says, to leave it its room. */
function sayKey(view: View): string {
  const { steps, words } = view;
  const unknown = steps.filter(({ value }) => value === null).length;
  const count = `${steps.length} ${steps.length === 1 ? words.step : words.steps}, `;
  if (unknown === steps.length) return count + words.noneKnown;
  return `${count}${brought(view, steps)}${unknown > 0 ? ` ${words.and} ${unknown} ${words.unknown}` : ""}`;
}

/** The key to all steps: how many there are and what they bring together. */
function StepsKey({ view }: { view: View }) {
  const { steps, words } = view;
  const known = steps.filter(({ value }) => value !== null);
  const unknown = steps.length - known.length;
  const lit = pickedOf(view);
  const [some, all] = [lit.length > 0, sumOf(lit) === sumOf(steps)];
  return (
    <StepList
      view={view}
      steps={steps}
      trigger={
        <Button
          data-slot="shortfall-more"
          variant="secondary"
          size="sm"
          // Its words break where the box is too narrow for them.
          className="touch-target h-auto min-h-(--control-sm) max-w-full py-0.5 text-start whitespace-normal"
        >
          {isDrawn(steps) && (
            // As its pieces are lit: none, some or all; on the middle of the capitals beside it.
            <span
              aria-hidden
              className="flex size-2.5 shrink-0 -translate-y-px flex-col overflow-hidden rounded-[3px]"
            >
              {!all && <span className="flex-1 bg-series-muted forced-colors:bg-[GrayText]" />}
              {some && <span className="flex-1 bg-accent forced-colors:bg-[Highlight]" />}
            </span>
          )}
          <span className="text-pretty">
            {steps.length} {steps.length === 1 ? words.step : words.steps},{" "}
            {known.length === 0 ? words.noneKnown : <Brings view={view} steps={known} />}
            {known.length > 0 && unknown > 0 && ` ${words.and} ${unknown} ${words.unknown}`}
          </span>
          <ChevronDownGlyph className="shrink-0 text-fg-muted" />
        </Button>
      }
    />
  );
}

/**
 * What is picked, or the piece the pointer is on: its square, its name, what it brings and, standing,
 * where it then ends. It stands after the key, so the key and its open list stay where they are.
 */
function Named({ view, ends, tight = false }: { view: View; ends: boolean; tight?: boolean }) {
  const { gap, words, picked } = view;
  const steps = useReading(view)?.steps ?? pickedOf(view);
  const lit = steps.every(({ key }) => picked.has(key));
  if (steps.length === 0) return null;
  const drawn = isDrawn(steps);
  // What all steps bring stands in their key already.
  const brings = steps.length < view.steps.length;
  return (
    <span
      data-slot="shortfall-name"
      className="flex max-w-full min-w-0 items-baseline gap-2 text-fg"
    >
      {drawn && <span aria-hidden className={cn(swatchShape, piecePaint(lit, true))} />}
      <span className="min-w-0">
        <span className={cn(tight && "block truncate")}>{namesOf(view, steps, 1)}</span>
        <span className="text-fg-muted">
          {brings && (
            <>
              {!tight && ", "}
              <Brings view={view} steps={steps} />
            </>
          )}
          {ends && drawn && (
            <>
              {(brings || !tight) && ", "}
              <span className="whitespace-nowrap">
                {words.then} <Amount view={view} value={endWith(gap, sumOf(steps))} />
              </span>
            </>
          )}
        </span>
      </span>
    </span>
  );
}

/** How wide the wide form of a standing measure is. */
export const measureWidth = (view: View): number =>
  Math.min(304, Math.max(256, BAR.up + 12 + textWidth(sayKey(view), TYPE.sm) + KEY));

/** Standing beside a plot, on its scale. The narrow form leaves key and names to `MeasureFoot`. */
export function StandingMeasure({
  view,
  plot,
  narrow,
}: {
  view: View;
  plot: PlotScale;
  narrow: boolean;
}) {
  const { gap, steps, picked, says, said, words } = view;
  const { height } = plot;
  const span = Math.abs(plot.domain[1] - plot.domain[0]) || 1;
  const pieces = pile(steps, picked, (LEAST / height) * span);
  const texts = BAR.up + 12;
  const width = narrow ? Math.max(112, slimWidth(view)) : measureWidth(view);
  const { goal, foot, head, names, figure, keys, brief, tight } = standingMeasure(gap, plot, {
    narrow,
    figure: says("rest"),
    keyed: steps.length > 0,
    keyLines: lineCount(sayKey(view), TYPE.sm, width - texts - KEY),
  });
  const at = (value: number) => px(Math.min(height, height - foot + (value / span) * height));
  const open = gap.state === "open";
  const keyed = !narrow && steps.length > 0 && (
    <div className="flex flex-col items-start gap-2.5 text-sm">
      <StepsKey view={view} />
      <Named view={view} ends tight={tight} />
    </div>
  );
  const goalName = says("goal") && <GoalName view={view} />;
  const endName = says("end") && (
    <>
      <Amount view={view} value={gap.from} />
      {!narrow && steps.length > 0 && ` ${words.without}`}
    </>
  );
  const nameClass = "text-xs whitespace-nowrap";
  const place = ({ top, bottom, align }: Block) => {
    const y = {
      start: `${top}px`,
      center: `calc(${(top + bottom) / 2}px - 50%)`,
      end: `calc(${bottom}px - 100%)`,
    };
    return {
      style: { left: align === "start" && top > foot ? 0 : texts, translate: `0px ${y[align]}` },
      className: cn("absolute top-0 right-0 flex flex-col gap-3", travels),
    };
  };
  return (
    <div data-slot="shortfall-measure" className="relative max-w-full" style={{ height, width }}>
      <div aria-hidden className="absolute inset-y-0 left-0" style={{ width: BAR.up }}>
        {open && <Rest view={view} way="up" from={px(height - head)} to={px(height - goal)} />}
        {pieces.length === 0 && (
          <span
            className="absolute left-[3px] h-px w-[9px] bg-line forced-colors:bg-[CanvasText]"
            style={{ top: foot }}
          />
        )}
        <div className="absolute inset-0" style={{ clipPath: rounded(foot, head, height) }}>
          <Pieces
            view={view}
            layouts={[drawPieces(pieces, at, (amount) => (amount / span) * height)]}
            way="up"
          />
        </div>
      </div>
      <GoalMark y={goal} width={BAR.up + 6} />
      {names && goalName && (
        <div
          className={cn("absolute top-0 text-fg", travels, nameClass)}
          style={{ left: texts, translate: levelAt(names.goal) }}
        >
          {goalName}
        </div>
      )}
      {names && endName && (
        <div
          className={cn("absolute top-0 text-fg-muted", travels, nameClass)}
          style={{ left: texts, translate: levelAt(names.end) }}
        >
          {endName}
        </div>
      )}
      <div {...place(figure)}>
        <div className="flex flex-col gap-1.5 empty:hidden">
          {!names && goalName && <div className={cn("text-fg", nameClass)}>{goalName}</div>}
          {says("rest") && (
            <div>
              <Figure view={view} narrow={narrow}>
                {said[narrow || brief ? "brief" : "under"]}
              </Figure>
            </div>
          )}
          {!names && endName && <div className={cn("text-fg-muted", nameClass)}>{endName}</div>}
        </div>
        {!keys && keyed}
      </div>
      {keys && keyed && <div {...place(keys)}>{keyed}</div>}
    </div>
  );
}

const rounded = (foot: number, head: number, height: number) =>
  `inset(${Math.min(head, foot - 2)}px 0px ${height - foot}px 0px round 2px)`;

/** Under the plot where the column is narrow: the key to the steps and what is picked. */
export function MeasureFoot({ view }: { view: View }) {
  if (view.steps.length === 0) return null;
  return (
    <div data-slot="shortfall-foot" className="flex flex-col items-start gap-2.5 text-sm">
      <StepsKey view={view} />
      <Named view={view} ends />
    </div>
  );
}

/** Lying in the width of its box: the measure, and under it the key and what is picked. */
export function LyingMeasure({ view }: { view: View }) {
  const { gap, steps, picked, says, said } = view;
  const whole = Math.max(gap.missing, gap.total) || 1;
  const open = gap.state === "open";
  const missing = saysMissing(view);
  const key = textWidth(sayKey(view), TYPE.sm) + KEY;
  const at = (value: number): Place => ({ share: value / whole, px: 0 });
  // The words by width; the bar is drawn once under them, so it moves with new data at any width.
  const layouts = byTier((width) => {
    // In the line itself, with a bit of it on both sides; else under it.
    const stretch = open ? (gap.rest / whole) * width : 0;
    const inline = says("rest")
      ? [said.before, said.short, said.least].find(
          (before) => stretch >= textWidth(before, TYPE.sm) + figureWidth(said) + INLINE,
        )
      : undefined;
    const written = inline !== undefined || !says("rest");
    // What key and names leave to the amount, with the gaps between the three.
    const beside = width - key - NAMES - 40;
    // The names on a line of their own, where key and amount leave them too little.
    const narrow =
      width < (written ? 552 : 860) || (written && missing && missingWidth(view) > beside);
    const room = narrow ? width : width - key - 240;
    const line = written ? undefined : restLine(view, room, true);
    return {
      inline,
      line,
      narrow,
      // The amount is at the line's end, right under it, where it finds no room beside the key.
      over: narrow && !(written && width >= key + missingWidth(view) + 20),
    };
  });
  const texts = layouts.map(({ tiers, layout: { inline, line, narrow, over } }, index) => {
    const amount = (line || missing) && (
      <div
        className={cn(
          "ms-auto text-end text-sm text-fg-muted",
          over ? "-mt-1" : "shrink-0",
          !narrow && "order-1",
        )}
      >
        {line ? <RestText view={view} line={line} /> : <Missing view={view} />}
      </div>
    );
    return (
      // New data may share out the widths in another way: that must not close an open list.
      <div key={index} data-tiers={tiers} className="shortfall-tiered flex flex-col gap-3">
        <div className="pointer-events-none relative h-6 overflow-x-clip">
          {inline !== undefined && (
            <div
              className={cn("absolute inset-0 flex items-center justify-center", travels)}
              // Over the middle of the open stretch: as far from the bar's middle as that is.
              style={{
                translate: css({ share: (gap.total + gap.missing) / 2 / whole - 0.5, px: 0 }),
              }}
            >
              <div className="pointer-events-auto bg-(--surface-below) px-3 text-sm whitespace-nowrap">
                <RestText view={view} line={{ missing: false }} before={inline} />
              </div>
            </div>
          )}
        </div>
        {over && amount}
        <div
          className={cn(
            "flex gap-x-5 gap-y-2.5 text-sm empty:hidden",
            // Beside the key the texts begin on its line, however many lines they have.
            narrow
              ? "flex-wrap items-center"
              : "items-start *:not-first:pt-[calc((var(--control-sm)-1lh)/2)] *:first:shrink-0",
          )}
        >
          {steps.length > 0 && <StepsKey view={view} />}
          {!over && amount}
          {steps.length > 0 && (
            <div className={cn("min-w-0 empty:hidden", narrow && "w-full")}>
              <Named view={view} ends={false} />
            </div>
          )}
        </div>
      </div>
    );
  });
  return (
    <div data-slot="shortfall-measure" className="relative">
      <div aria-hidden className="absolute inset-x-0 top-0 h-6">
        <div className="absolute inset-x-0 top-1.5" style={{ height: BAR.along }}>
          {open && <Rest view={view} way="along" from={at(gap.total)} to={at(gap.missing)} />}
          {gap.total === 0 && open && (
            <span className="absolute top-[1.5px] left-0 h-[9px] w-px bg-line forced-colors:bg-[CanvasText]" />
          )}
          <div className="absolute inset-0 overflow-hidden rounded-[2px]">
            <Pieces
              view={view}
              layouts={TIERS.map((width) =>
                drawPieces(
                  pile(steps, picked, (LEAST / width) * whole),
                  at,
                  (amount) => (amount / whole) * width,
                ),
              )}
              way="along"
            />
          </div>
        </div>
        {isAhead(gap) && <LyingGoalMark at={gap.missing / whole} className="inset-y-0" />}
      </div>
      {texts}
    </div>
  );
}
