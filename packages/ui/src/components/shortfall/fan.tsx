"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { Toggle } from "@base-ui/react/toggle";
import { type ComponentProps, type CSSProperties, useMemo, useState } from "react";

import { fixed } from "@/internal/chart/fixed";
import type { PlotScale } from "@/internal/chart/plot-aside";
import { swatchShape } from "@/internal/chart/swatch";
import { lineCount, tabular, textWidth } from "@/internal/text-width";
import { cn } from "@/lib/cn";

import {
  APART,
  BAR,
  type Branch,
  byTier,
  CHIP,
  CUT,
  isAhead,
  isSized,
  lyingFan,
  middleOf,
  OPEN,
  PITCH,
  type Placed,
  pushed,
  standingFan,
  type Step,
  TIERS,
} from "./gap";
import { useKey } from "./keys";
import { bends, bentOf, loose, type Place, px, stretch, type Way } from "./shapes";
import { StepList } from "./step-list";
import { type Look, type Shared, shared, spanOf, tiered, variants } from "./tiers";
import {
  Amount,
  boundOf,
  Brings,
  Ends,
  Figure,
  GoalMark,
  GoalName,
  idOf,
  isDrawn,
  levelAt,
  litPaint,
  LyingGoalMark,
  middleAt,
  Missing,
  missingWidth,
  moreOf,
  moves,
  quietPaint,
  ReadsWithin,
  restLine,
  RestText,
  saysMissing,
  slimWidth,
  spoken,
  travels,
  TYPE,
  useEntrance,
  useReading,
  useReadsFocus,
  useReadsOver,
  useReadToTheEnd,
  useSpoken,
  type View,
  writeFar,
} from "./view";

/*
 * The fan: the steps to scale on the bar, and from each a band, as wide as the step is large, to a chip
 * a finger can press. The chips are alike, so how much a step brings is read from its band. The steps
 * keep their order: a chip never moves away from under a finger.
 */

/** How far a band runs from the bar to the chips. */
const REACH = { wide: 40, narrow: 18, along: 32 } as const;
/** How wide the band of steps nobody can size is: a dashed line. */
const THREAD = 1.5;
/** The least of a band that is lit where picked steps are a small part of those behind its chip. */
const SEEN = 2;
/** How far a band runs on under its chip, whose round would else leave its corners open (`shortfall.css`). */
const PAST = 12;

/** How wide the chips are: as the longest text among them needs. */
function chipWidth(view: View, least: number): number {
  const { steps, words } = view;
  const texts = [
    ...(steps.length > 2 ? [moreOf(view, steps.length - 1)] : []),
    ...steps.map(({ value }) => (value === null ? words.unknown : writeFar(view, value))),
  ];
  return Math.max(least, 20 + Math.max(...texts.map((text) => textWidth(tabular(text), TYPE.xs))));
}

/** The chip that marks a day on a time chart, as a key: raised, and lit while it is picked. */
function Chip({ lit, className, ...props }: ComponentProps<"button"> & { lit: boolean }) {
  return (
    <button
      type="button"
      data-lit={lit || undefined}
      className={cn(
        "touch-target relative flex h-6 w-full items-center justify-center rounded-full px-2 text-xs leading-none font-medium whitespace-nowrap tabular-nums",
        "bg-raised depth-raised text-fg-body depth-tone-tile",
        "transition-[scale,color,box-shadow] spring-seat hover:depth-raised-hover hover:spring-snap active:spring-snap motion-safe:active:scale-94",
        "before:absolute before:inset-0 before:rounded-full before:opacity-0 before:shadow-[0_3px_14px_1px_color-mix(in_oklab,var(--lf-accent)_38%,transparent)] before:transition-opacity before:spring-settle data-lit:before:opacity-100 forced-colors:before:hidden",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent data-lit:text-accent",
        "forced-colors:data-lit:not-focus-visible:outline-2 forced-colors:data-lit:not-focus-visible:-outline-offset-1 forced-colors:data-lit:not-focus-visible:outline-[Highlight]",
        className,
      )}
      {...props}
    />
  );
}

/** A branch's chip: a step that is picked with it, or a key to the list of the steps behind it. */
function BranchChip({ view, branch }: { view: View; branch: Branch }) {
  const { kind, steps, picked } = branch;
  const { words } = view;
  const [by] = useState(() => ({}));
  const reading = { ...branch, by };
  const over = { ...useReadsOver(reading), ...useReadsFocus(reading) };
  useReadToTheEnd(reading);
  const lit = picked.length > 0;
  if (kind === "one") return <StepChip view={view} step={steps[0]!} lit={lit} over={over} />;
  return (
    <StepList
      view={view}
      steps={steps}
      trigger={
        <Chip
          data-slot="shortfall-more"
          lit={lit}
          aria-label={
            (kind === "rest"
              ? `${moreOf(view, steps.length, true)}, ${spoken(view, steps)}`
              : `${steps.length} ${words.unknown}`) +
            (lit ? `, ${picked.length} ${words.ofThem}` : "")
          }
          {...over}
        >
          {kind === "rest" ? (
            moreOf(view, steps.length)
          ) : (
            <i className="text-[0.6875rem] font-normal">
              {steps.length} {words.unknown}
            </i>
          )}
        </Chip>
      }
    />
  );
}

/** The chip of a single step. Its name is its content: a label could not say what language a step is in. */
function StepChip({
  view,
  step,
  lit,
  over,
}: {
  view: View;
  step: Step;
  lit: boolean;
  /** What reads it. */
  over: ReturnType<typeof useReadsOver> & ReturnType<typeof useReadsFocus>;
}) {
  const steps = useMemo(() => [step], [step]);
  const { ref, onFocus, onBlur } = useKey(steps);
  return (
    <Toggle
      ref={ref}
      data-slot="shortfall-chip"
      pressed={lit}
      onPressedChange={() => view.toggle(step.key)}
      render={<Chip lit={lit} />}
      {...mergeProps<typeof Toggle>(over, { onFocus, onBlur })}
    >
      <span className="sr-only">
        <span lang={step.lang}>{step.name}</span>
        {`, ${view.masked ? "" : boundOf(view, steps)}`}
      </span>
      {step.value === null ? (
        <i className="font-normal">{view.words.unknown}</i>
      ) : (
        <Amount view={view} value={step.value} far />
      )}
    </Toggle>
  );
}

/** A stretch of the bar, or a band: all of it, and the part that is lit where only some of its steps are. */
type Parts = { whole: Look; lit: Look };

/** A branch as it is drawn in one layout: its stretch of the bar, and its band. */
type Drawn = {
  branch: Branch;
  /** Cut out by `shortfall-stretch`. */
  piece: Parts;
  /** Cut out by `shortfall-band`; a branch nobody can size has none, but a line (`thread`). */
  band: Parts;
  /** Where the line of a branch nobody can size runs: from the bar to its chip, and how late it bends. */
  thread: { bar: Place; chip: number; late: number };
};

/** The edges of a band at its chip, and how much later than halfway each of them bends. */
const toChip = (near: string, far: string, late: number, later: number): Look => ({
  "--near": near,
  "--far": far,
  "--late": `${fixed(late)}px`,
  "--later": `${fixed(later)}px`,
});

/**
 * The branches of the layouts there are, each once, whatever steps it has in them. They stand in the
 * page as in every layout: the steps in their order, those that share a chip, and those nobody can size.
 * So none changes its place there when the data does: one that did would jump, and not move on.
 */
const inLayouts = <Item extends { branch: Branch }>(layouts: readonly (readonly Item[])[]) =>
  [
    (branch: Branch) => isSized(branch) && branch.kind === "one",
    (branch: Branch) => isSized(branch) && branch.kind !== "one",
    (branch: Branch) => !isSized(branch),
  ].flatMap((keep) =>
    shared(
      layouts.map((layout) => layout.filter(({ branch }) => keep(branch))),
      ({ branch: { key } }) => ({ id: key, name: key }),
    ),
  );

/**
 * How much of a branch is lit: all of a picked step, and in the rest what its picked ones bring, but
 * never less than is seen in its `width`.
 */
function partOf({ kind, from, to, lit, picked }: Branch, width: number): number {
  if (kind === "one") return Number(picked.length > 0);
  return lit > 0 ? Math.min(1, Math.max(lit / (to - from), SEEN / width)) : 0;
}

/** Whether some of the steps behind one chip are picked, and bring something. */
const isPartLit = ({ kind, lit }: Branch) => kind === "rest" && lit > 0;

const layer = "pointer-events-none absolute inset-0";

type BandsProps = {
  view: View;
  /** What is drawn in each layout. */
  layouts: readonly (readonly Drawn[])[];
  /** How far the bands run, in px. */
  reach: number;
  way: Way;
};

type BandProps = Omit<BandsProps, "layouts"> & { drawn: Omit<Shared<Drawn>, "key"> };

/** The bands, in a box from under the bar's edge to under the chips. */
function Bands({ layouts, ...props }: BandsProps) {
  const only = (keep: (branch: Branch) => boolean) =>
    layouts.map((drawn) => drawn.filter(({ branch }) => keep(branch)));
  const threads = shared(
    only((branch) => !isSized(branch)),
    ({ branch, thread: { bar, chip, late } }) => {
      // It cannot be moved to another place, so a new line comes in where it has to be.
      const place = `${branch.key} ${bar.share} ${bar.px} ${chip}`;
      return { id: `${place} ${Math.round(late)}`, name: place };
    },
  );
  return (
    <>
      {inLayouts(only(({ steps }) => isDrawn(steps))).map(({ key, ...band }) => (
        <Band key={key} drawn={band} {...props} />
      ))}
      {threads.map(({ key, ...thread }) => (
        <Thread key={key} drawn={thread} {...props} />
      ))}
    </>
  );
}

/** How far a line runs on under its chip, so that no dash ends beside it. */
const UNDER_CHIP = 4;

/**
 * The band of steps nobody can size: a dashed line, as thin all along. A lying one is as wide as from
 * its place on the bar to its chip, which only CSS knows; so it is drawn to both sides, and the one
 * that would run the other way has no width.
 */
function Thread({ view, drawn, reach, way }: BandProps) {
  const { branch, thread } = drawn.item;
  const { bar, chip } = thread;
  // To the pixel, so that the widths it bends the same at share it.
  const late = Math.round(thread.late);
  const place = tiered(drawn.at.map((at) => at && {}));
  const entrance = useEntrance(view, place["data-tiers"]);
  const on = branch.picked.length > 0;
  const read = useReading(view)?.key === branch.key;
  const [out, back] = [fixed(reach * 0.55 + late), fixed(reach * 0.45 + late)];
  const end = reach + 1;
  const line = (d: string, viewBox: string, style: CSSProperties) => (
    <svg
      data-slot="shortfall-band"
      data-unknown=""
      viewBox={viewBox}
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth={THREAD}
      strokeDasharray="3 3"
      className={cn(
        "pointer-events-none absolute transition-[color,opacity] spring-settle",
        entrance,
        on
          ? "text-accent forced-colors:text-[Highlight]"
          : cn(read ? "text-fg-muted" : "text-line", "forced-colors:text-[GrayText]"),
      )}
      style={style}
    >
      <path d={d} vectorEffect="non-scaling-stroke" />
    </svg>
  );
  if (way === "up") {
    const [from, to] = [fixed(bar.px), fixed(chip)];
    const top = Math.min(bar.px, chip) - THREAD;
    const box = [end + UNDER_CHIP, Math.abs(bar.px - chip) + 2 * THREAD] as const;
    return line(
      `M1 ${from}C${out} ${from} ${back} ${to} ${end} ${to}h${UNDER_CHIP}`,
      `0 ${top} ${box[0]} ${box[1]}`,
      { left: 0, top, width: box[0], height: box[1] },
    );
  }
  const height = end + UNDER_CHIP;
  const draw = (from: number, to: number, left: string, width: string) => (
    // A pixel more on both sides, for half the line; Safari draws an SVG without a width all the same,
    // so it is the box around it that cuts it away.
    <span
      className="pointer-events-none absolute top-0 overflow-hidden"
      style={{ left: `calc(${left} - 1px)`, width: `max(0px, ${width} + 2px)`, height }}
    >
      {line(
        `M${from} 1C${from} ${out} ${to} ${back} ${to} ${end}v${UNDER_CHIP}`,
        `0 0 100 ${height}`,
        { left: 1, top: 0, width: "calc(100% - 2px)", height, overflow: "visible" },
      )}
    </span>
  );
  return (
    <span className="shortfall-tiered contents" {...place}>
      {draw(0, 100, loose(bar), `${fixed(chip)}px - ${loose(bar)}`)}
      {draw(100, 0, `${fixed(chip)}px`, `${loose(bar)} - ${fixed(chip)}px`)}
    </span>
  );
}

/** The paint of a band: a stretch of the bar, thinned with the ground. */
const bandPaint = (lit: boolean, read: boolean) =>
  lit
    ? "bg-[color-mix(in_oklab,var(--lf-accent)_40%,var(--surface-below))] forced-colors:bg-[Highlight]"
    : read
      ? "bg-[color-mix(in_oklab,var(--lf-text)_30%,var(--surface-below))] forced-colors:bg-[GrayText]"
      : "bg-[color-mix(in_oklab,var(--lf-text)_18%,var(--surface-below))] forced-colors:bg-[GrayText]";

/**
 * From a stretch of the bar to its chip. The steps behind one chip have one band, of which only the part
 * of the picked ones is lit, along the edge where their stretch begins.
 */
function Band({ view, drawn: { item, at }, way }: BandProps) {
  const { branch } = item;
  const look = tiered(at.map((drawn) => drawn?.band.whole));
  const entrance = useEntrance(view, look["data-tiers"]);
  const cut = cn(
    layer,
    "shortfall-tiered shortfall-band",
    way === "along" ? "shortfall-band-along" : "shortfall-band-up",
    moves,
  );
  const read = useReading(view)?.key === branch.key;
  const whole = branch.kind === "one" && branch.picked.length > 0;
  const lit = at.map((drawn) => (drawn && isPartLit(drawn.branch) ? drawn.band.lit : undefined));
  return (
    <>
      <span
        data-slot="shortfall-band"
        data-lit={whole || undefined}
        className={cn(cut, "pointer-events-auto", entrance, bandPaint(whole, read))}
        {...look}
        {...useReadsOver(branch)}
      >
        <ReadsWithin at={at.map((drawn) => drawn?.branch)} />
      </span>
      {lit.some(Boolean) && (
        <span
          data-slot="shortfall-band"
          data-lit=""
          className={cn(cut, bandPaint(true, read))}
          {...tiered(lit)}
        />
      )}
    </>
  );
}

/**
 * A chip over the end of its band. Under it lies the ground, a hair larger: a chip's edge is
 * see-through, and its band would tint it.
 */
function PlacedChip({
  view,
  chip: { item, at },
  width,
  top,
}: {
  view: View;
  /** Its branch in each layout, and how far from the left it stands, in px. */
  chip: Omit<Shared<{ branch: Branch; x: number }>, "key">;
  width: number;
  top: number;
}) {
  const { branch } = item;
  // Behind „3 weitere“ are others from width to width, and new data shares them out anew. So it is a key
  // of its own at every width: that one stays, with its list open and the focus on it.
  const chips =
    branch.kind === "rest"
      ? at.flatMap((place, tier) => (place ? [{ branch: place.branch, tier }] : []))
      : [{ branch, tier: "all" }];
  useReadToTheEnd(branch);
  const { style, ...tiers } = tiered(at.map((place) => place && { "--x": `${place.x}px` }));
  return (
    <span
      className={cn(
        "group/chip pointer-events-auto absolute top-0 left-0 shortfall-tiered",
        travels,
        useEntrance(view, tiers["data-tiers"]),
      )}
      {...tiers}
      style={{ ...style, width, translate: `var(--x) ${top}px` }}
    >
      <span
        aria-hidden
        // It gives way with the chip when that is pressed, or the band would end beside it.
        className="absolute -inset-px rounded-full bg-(--surface-below) transition-[scale] spring-seat motion-safe:group-active/chip:scale-94 motion-safe:group-active/chip:spring-snap forced-colors:hidden"
      />
      {chips.map(({ branch: own, tier }) => (
        <span
          key={tier}
          className="shortfall-tiered contents"
          {...tiered(at.map((_, other) => (tier === "all" || tier === other ? {} : undefined)))}
        >
          <BranchChip view={view} branch={own} />
        </span>
      ))}
    </span>
  );
}

/**
 * The pieces of the bar, each cut out of a box as large as all of it, over the open stretch. What
 * parts one from the next is a cut of the ground at its end, so while pieces move there is no hole.
 *
 * What is kept when the data changes, and from width to width, is the places, not the steps, and one
 * more place without a size closes the pile (`end`): a piece that is new grows out of the pile's end,
 * and one that is gone closes there, instead of standing apart from the others while these move.
 */
function Pieces({
  view,
  layouts,
  ends,
  way,
}: {
  view: View;
  layouts: readonly (readonly Drawn[])[];
  /** Where the pile ends in each layout. */
  ends: readonly Place[];
  way: Way;
}) {
  const places = layouts.map((drawn, tier) => {
    const end = spanOf(ends[tier]!, ends[tier]!);
    return [
      ...drawn.filter(({ branch }) => isDrawn(branch.steps)),
      { branch: nothing, piece: { whole: end, lit: end } },
    ];
  });
  return Array.from({ length: Math.max(...places.map(({ length }) => length)) }, (_, place) => (
    <Piece key={place} view={view} at={places.map((layout) => layout[place])} way={way} />
  ));
}

/** What stands at the pile's end: a place without a step. */
const nothing: Branch = { key: "", kind: "one", steps: [], picked: [], from: 0, to: 0, lit: 0 };

type PieceAt = Pick<Drawn, "branch" | "piece">;

/** A place on the bar: its outline is one, and in it lies the paint of the steps it stands for. */
function Piece({ view, at, way }: { view: View; at: readonly (PieceAt | undefined)[]; way: Way }) {
  const cut = way === "along" ? "shortfall-stretch-along" : "shortfall-stretch-up";
  const paints = variants(
    at.map((drawn) => (drawn?.branch === nothing ? undefined : drawn)),
    ({ branch }) => `${branch.kind} ${idOf(branch.steps)}`,
  );
  return (
    <span
      className="shortfall-tiered contents"
      {...tiered(
        at.map(
          (drawn) =>
            drawn && {
              ...drawn.piece.whole,
              "--cut": `${drawn.branch === nothing ? 0 : CUT[way]}px`,
            },
        ),
      )}
    >
      <span className={cn(layer, cut, moves, "bg-(--surface-below) forced-colors:bg-[Canvas]")} />
      <span className={cn(layer, cut, moves, "[--cut:0px]")}>
        {paints.map(({ key, ...paint }) => (
          <Paint key={key} view={view} paint={paint} cut={cut} />
        ))}
      </span>
    </span>
  );
}

/** The paint of a piece: lit where its step is picked, and in the rest the part of its picked ones. */
function Paint({
  view,
  paint: { item, at },
  cut,
}: {
  view: View;
  paint: Omit<Shared<PieceAt>, "key">;
  cut: string;
}) {
  const { branch } = item;
  const whole = branch.kind === "one" && branch.picked.length > 0;
  const read = useReading(view)?.key === branch.key;
  return (
    <>
      <span
        data-slot="shortfall-piece"
        data-lit={whole || undefined}
        className={cn(
          layer,
          "pointer-events-auto shortfall-tiered",
          moves,
          whole ? litPaint : quietPaint(read, "bg-line"),
        )}
        {...tiered(at.map((drawn) => drawn && {}))}
        {...useReadsOver(branch)}
      />
      {isPartLit(branch) && (
        <span
          data-slot="shortfall-piece"
          data-lit=""
          className={cn(layer, "shortfall-tiered", cut, moves, litPaint)}
          // Whatever cut the place has: it ends in the middle of a piece.
          {...tiered(at.map((drawn) => drawn && { ...drawn.piece.lit, "--cut": "0px" }))}
        />
      )}
    </>
  );
}

/** The open stretch: a quiet trough up to the goal. */
const trough =
  "bg-fg/14 forced-colors:bg-transparent forced-colors:outline forced-colors:-outline-offset-1 forced-colors:outline-[GrayText]";

/**
 * The names beside the lit chips, each centred on its own, or of the one that is looked at. They are of
 * one size however many there are, and never change it: two lines are as high as from one chip to the
 * next, so names of neighbours never touch.
 */
function ChipNames({
  view,
  placed,
  left,
}: {
  view: View;
  placed: readonly Placed[];
  left: number;
}) {
  const { own } = useSpoken(view);
  const read = useReading(view);
  const named = placed.filter(({ key, picked }) => (own ? key === read?.key : picked.length > 0));
  return named.map((branch) => {
    const near = named.some(
      ({ key, centre }) => key !== branch.key && Math.abs(centre - branch.centre) <= PITCH.wide,
    );
    return (
      <div
        key={branch.key}
        data-slot="shortfall-name"
        className={cn("absolute top-0 right-0 text-xs leading-4 text-fg", travels)}
        style={{ left, translate: middleAt(branch.centre) }}
      >
        <ChipName view={view} branch={branch} near={near} />
      </div>
    );
  });
}

/**
 * What a chip stands for beside it: its step, or those of its steps that are picked. Of more than one
 * the names are said where each has a line for itself, and else how many they are.
 */
function ChipName({ view, branch, near }: { view: View; branch: Branch; near: boolean }) {
  const { kind, steps, picked } = branch;
  const { words } = view;
  const named = kind === "one" ? steps : picked;
  if (named.length === 0)
    return kind === "unknown" ? (
      words.noneKnown
    ) : (
      <>
        {words.together} <Brings view={view} steps={steps} />
      </>
    );
  if (named.length === 1)
    return (
      <span
        lang={named[0]!.lang}
        className={cn("text-pretty", near ? "line-clamp-2" : "line-clamp-3")}
      >
        {named[0]!.name}
      </span>
    );
  if (named.length === 2 && named.every(({ name }) => textWidth(name, TYPE.xs) <= NAMES - 8))
    return named.map(({ key, name, lang }) => (
      <span key={key} lang={lang} className="block truncate">
        {name}
      </span>
    ));
  return (
    <>
      {named.length} {words.ofThem}
      {isDrawn(named) && (
        <span className="text-fg-muted">
          , <Brings view={view} steps={named} />
        </span>
      )}
    </>
  );
}

/** How wide the texts beside the chips are. */
const NAMES = 160;
/** The narrowest box the wide form stands in (`shortfall.tsx`): so much room its words can count on. */
const LEAST_WIDE = 288;
/** The most steps that are named one under the other. */
const MOST_NAMED = 3;

/** How wide the wide form of a standing fan is. */
export const fanWidth = (view: View): number =>
  BAR.up + REACH.wide + chipWidth(view, 72) + 12 + NAMES + 5;

/** Standing beside a plot, on its scale. The narrow form leaves the names to `FanFoot`. */
export function StandingFan({
  view,
  plot,
  narrow,
}: {
  view: View;
  plot: PlotScale;
  narrow: boolean;
}) {
  const { gap, steps, picked, says, said, write } = view;
  const { height } = plot;
  const known = gap.total > 0;
  const reach = narrow ? REACH.narrow : REACH.wide;
  const chip = chipWidth(view, narrow ? 64 : 72);
  const chips = BAR.up + reach;
  const width = narrow ? Math.max(chips + chip + 15, slimWidth(view)) : fanWidth(view);
  const lay = (words: number) => {
    const fan = standingFan(gap, steps, picked, plot, {
      narrow,
      figure: says("rest"),
      named: says("goal"),
      lines: narrow ? 0 : Number(says("end")) + Number(known),
      words,
    });
    const left = fan.beside ? BAR.up + 12 : fan.clear ? chips : 0;
    // A goal without a name of its own is named in the words of the figure.
    const goal = said.goal !== undefined && says("goal") && !fan.named ? said.goal : undefined;
    const text = goal ? `${goal} ${write(gap.to)}` : said[narrow ? "brief" : "under"];
    const room = (narrow ? width : LEAST_WIDE) - left;
    return { fan, left, goal, needs: lineCount(text, narrow ? TYPE.xs : TYPE.sm, room) };
  };
  // Where they stand says how much room the words have, and how many lines they take where they stand.
  const first = lay(1);
  const { fan, left: texts, goal } = first.needs > 1 ? lay(first.needs) : first;
  const up = (y: number) => px(height - y);
  // Where the last piece ends, which the band of steps nobody can size leaves the bar at.
  const rim = Math.min(fan.foot, ...fan.placed.filter(isSized).map(({ top }) => top));
  const late = bends(
    fan.placed.map(({ top, foot, meets, ...branch }) =>
      isSized(branch)
        ? { start: top, end: foot, to: meets }
        : { start: rim - THREAD, end: rim, to: meets },
    ),
    reach,
  );
  const drawn = fan.placed.map((branch, index): Drawn => {
    const { top, foot, meets } = branch;
    const [start, end] = late[index]!;
    const { half } = branch;
    const part = partOf(branch, foot - top);
    const bent = bentOf(part, foot - top);
    const litTop = foot - part * (foot - top);
    const [near, far] = [loose(px(meets - half)), loose(px(meets + half))];
    const lit = loose(px(meets + half - Math.max(SEEN, part * 2 * half)));
    return {
      branch,
      piece: { whole: spanOf(up(foot), up(top)), lit: spanOf(up(foot), up(litTop), SEEN) },
      // Its upper edge first: a lit part lies at the lower one, where the stretch begins.
      band: {
        whole: { ...spanOf(px(top), px(foot)), ...toChip(near, far, start, end) },
        lit: {
          ...spanOf(px(litTop), px(foot)),
          ...toChip(lit, far, end + bent * (start - end), end),
        },
      },
      thread: { bar: px(rim - THREAD / 2), chip: meets, late: (start + end) / 2 },
    };
  });
  const open = gap.state === "open";
  return (
    <div data-slot="shortfall-fan" className="relative" style={{ height, width, maxWidth: "100%" }}>
      <div
        aria-hidden
        className="absolute inset-y-0"
        style={
          {
            left: BAR.up - 1,
            width: reach + 1 + PAST,
            "--reach": `${reach + 1}px`,
          } as CSSProperties
        }
      >
        <Bands view={view} layouts={[drawn]} reach={reach} way="up" />
      </div>
      <div
        aria-hidden
        className={cn("absolute inset-y-0 left-0", moves)}
        style={{
          width: BAR.up,
          clipPath: stretch(up(fan.foot), up(Math.min(fan.head, fan.goal)), "up", {
            least: 2,
            round: 2,
          }),
        }}
      >
        {open && (
          <span
            className={cn(layer, moves, trough)}
            style={{ clipPath: stretch(up(fan.foot), up(fan.goal), "up") }}
          />
        )}
        {/* There the trough is an outline, which the foot of the bar would leave open. */}
        <span
          className="absolute inset-x-0 hidden h-px bg-[GrayText] forced-colors:block"
          style={{ bottom: height - fan.foot }}
        />
        <Pieces view={view} layouts={[drawn]} ends={[up(rim)]} way="up" />
      </div>
      <GoalMark y={fan.goal} width={BAR.up + 6} />
      {says("rest") && (
        <div
          className={cn("absolute top-0 right-0", travels)}
          style={{ left: texts, translate: `0 ${fan.figure}px` }}
        >
          <Figure view={view} narrow={narrow}>
            {goal ? (
              <>
                {goal} <Amount view={view} value={gap.to} />
              </>
            ) : (
              said[narrow ? "brief" : "under"]
            )}
          </Figure>
        </div>
      )}
      {fan.named && (
        <div
          className={cn("absolute top-0 text-xs whitespace-nowrap text-fg", travels)}
          style={{ left: BAR.up + 12, translate: levelAt(fan.name) }}
        >
          <GoalName view={view} />
        </div>
      )}
      {/* A chip's target reaches as far as the next chip and no further, so each takes its own press. */}
      <div
        // The box lies over bar and bands, which are read too.
        className="pointer-events-none absolute inset-0"
        style={
          { "--touch-target-size": `${narrow ? 44 : 2 * PITCH.wide - CHIP}px` } as CSSProperties
        }
      >
        {fan.placed.map((branch) => {
          const place = { branch, x: chips };
          return (
            <PlacedChip
              key={branch.key}
              view={view}
              chip={{ item: place, at: [place] }}
              width={chip}
              top={branch.centre - CHIP / 2}
            />
          );
        })}
      </div>
      {!narrow && (
        <>
          <ChipNames view={view} placed={fan.placed} left={chips + chip + 12} />
          <Ends
            view={view}
            className={cn("absolute top-0 text-xs whitespace-nowrap", travels)}
            style={{ left: fan.clear ? chips : 0, translate: `0 ${fan.ends}px` }}
          />
        </>
      )}
    </div>
  );
}

/** What stands for a step before its name: its piece as it is lit, or its dashes where it has none. */
function Swatch({ steps, own }: { steps: readonly Step[]; own: boolean }) {
  if (isDrawn(steps))
    return <span aria-hidden className={cn(swatchShape, own ? quietPaint(true, "") : litPaint)} />;
  return (
    <svg
      aria-hidden
      viewBox="0 0 10 10"
      className={cn(
        swatchShape,
        own
          ? "text-fg-muted forced-colors:text-[GrayText]"
          : "text-accent forced-colors:text-[Highlight]",
      )}
    >
      <path d="M0 5h10" stroke="currentColor" strokeWidth={THREAD} strokeDasharray="4 2" />
    </svg>
  );
}

/**
 * What is picked, or looked at, where names stand in a place of their own and not beside their chips:
 * each step on its own line behind its square, so it is plain where one ends. The first ones are named
 * and the others counted. `sum` says what several bring together.
 */
function Named({ view, sum, className }: { view: View; sum: boolean; className?: string }) {
  const { words } = view;
  const { steps, own } = useSpoken(view);
  const nobodyKnows = useReading(view)?.key === "unknown";
  if (steps.length === 0) return null;
  // A chip for several is looked at: it counts them.
  const counted = own && steps.length > 1;
  const shown = counted ? [] : steps.length > MOST_NAMED ? steps.slice(0, -1 + MOST_NAMED) : steps;
  const others = steps.length - shown.length;
  const together = (
    <>
      {words.together} <Brings view={view} steps={steps} />
    </>
  );
  return (
    <div
      data-slot="shortfall-name"
      className={cn("flex min-w-0 flex-col gap-0.5 text-fg", className)}
    >
      {shown.map((step) => (
        <span key={step.key} className="flex items-baseline gap-2">
          <Swatch steps={[step]} own={own} />
          <span lang={step.lang} className="min-w-0 text-pretty">
            {step.name}
          </span>
        </span>
      ))}
      {counted && (
        <span className="flex items-baseline gap-2">
          <Swatch steps={steps} own />
          <span className="min-w-0">
            {nobodyKnows ? `${steps.length} ${words.steps}` : moreOf(view, steps.length, true)}
            <span className="text-fg-muted">, {nobodyKnows ? words.noneKnown : together}</span>
          </span>
        </span>
      )}
      {!counted && steps.length > 1 && (others > 0 || sum) && (
        <span className="ps-4.5 text-fg-muted">
          {others > 0 && `${words.and} ${moreOf(view, others)}`}
          {others > 0 && sum && ", "}
          {sum && together}
        </span>
      )}
    </div>
  );
}

/** Under the plot where the column is narrow: which steps are picked, and where it ends. */
export function FanFoot({ view }: { view: View }) {
  return (
    <div data-slot="shortfall-foot" className="flex flex-col gap-2.5 text-sm">
      <Named view={view} sum={false} />
      <Ends view={view} className="flex flex-col gap-0.5" />
    </div>
  );
}

/** The least room the names of what is picked have beside the figure of a lying fan. */
const NAMES_BESIDE = 200;
/** How many chips a lying fan has at least before it leaves the end of their row to the goal. */
const CHIPS_BESIDE = 4;

/** Lying in the width of its box: the bar, the chips under it, and the words under both. */
export function LyingFan({ view }: { view: View }) {
  const { gap, steps, picked } = view;
  const chip = chipWidth(view, 72);
  const missing = 20 + missingWidth(view);
  const rows = TIERS.map((width) => {
    // All that is missing stands under the goal's mark, after the chips, where that costs them little:
    // no step loses its own chip for it while all have one.
    const most = lyingFan(gap, steps, picked, width, chip);
    const fewer = lyingFan(gap, steps, picked, width, chip, missing);
    const goal =
      saysMissing(view) &&
      fewer.length * (chip + APART) - APART + missing <= width &&
      (fewer.length === most.length ||
        (fewer.length >= CHIPS_BESIDE && most.some(({ kind }) => kind === "rest")));
    return { goal, branches: goal ? fewer : most };
  });
  const words = byTier((width, tier) => {
    // The figure beside the names, so it keeps its place whatever is picked, or else on its own line.
    const room = width - 20 - NAMES_BESIDE;
    const all = !rows[tier]!.goal;
    const first = restLine(view, room, all);
    const beside = first !== undefined && first.split === undefined && first.wide <= room;
    return { beside, line: beside ? first : restLine(view, width, all) };
  });
  return (
    <div data-slot="shortfall-fan" className="flex flex-col gap-2.5">
      <LyingBar view={view} rows={rows} chip={chip} />
      {words.map(({ tiers, layout: { beside, line } }, index) => (
        <div
          key={index}
          data-tiers={tiers}
          className={cn(
            "shortfall-tiered flex items-baseline justify-end gap-x-5 gap-y-1 text-sm",
            !beside && "flex-wrap",
          )}
        >
          <Named view={view} sum className="me-auto" />
          {line && (
            <div className={cn(beside && "shrink-0")}>
              <RestText view={view} line={line} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** What the chips of a layout stand for, and whether all that is missing stands under the goal's mark. */
type Row = { branches: readonly Branch[]; goal: boolean };

function LyingBar({ view, rows, chip }: { view: View; rows: readonly Row[]; chip: number }) {
  const { gap } = view;
  const whole = Math.max(gap.missing, gap.total) || 1;
  const pitch = chip + APART;
  const layouts = rows.map(({ branches }, tier) =>
    drawLying(view, branches, { tier, whole, chip }),
  );
  const chips = inLayouts(
    rows.map(({ branches }) => branches.map((branch, index) => ({ branch, x: index * pitch }))),
  );
  return (
    <div
      className="relative"
      style={{ height: chips.length > 0 ? BAR.along + REACH.along + CHIP : BAR.along }}
    >
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0"
        style={{ top: BAR.along - 1, "--reach": `${REACH.along + 1}px` } as CSSProperties}
      >
        <Bands
          view={view}
          layouts={layouts.map(({ drawn }) => drawn)}
          reach={REACH.along}
          way="along"
        />
      </div>
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 overflow-hidden rounded-[2px]"
        style={{ height: BAR.along }}
      >
        {(gap.state === "open" || gap.total === 0) && <span className={cn(layer, moves, trough)} />}
        <Pieces
          view={view}
          layouts={layouts.map(({ drawn }) => drawn)}
          ends={layouts.map(({ end }) => end)}
          way="along"
        />
      </div>
      {/* A goal that lies before the end is not on this bar. */}
      {isAhead(gap) && <LyingGoalMark at={gap.missing / whole} className="-top-1 h-4" />}
      {rows.some(({ goal }) => goal) && (
        <div
          // On the ground itself, whatever box of a band lies under it.
          className="absolute right-0 bottom-0 shortfall-tiered flex items-center bg-(--surface-below) text-sm text-fg-muted"
          {...tiered(rows.map(({ goal }) => (goal ? {} : undefined)))}
          style={{ height: CHIP }}
        >
          <Missing view={view} />
        </div>
      )}
      {chips.map(({ key, ...placed }) => (
        <PlacedChip
          key={key}
          view={view}
          chip={placed}
          width={chip}
          top={BAR.along + REACH.along}
        />
      ))}
    </div>
  );
}

/** Bar and bands of a lying fan in the boxes of one width step, and where its pile of pieces ends. */
function drawLying(
  { gap }: View,
  branches: readonly Branch[],
  { tier, whole, chip }: { tier: number; whole: number; chip: number },
): { drawn: Drawn[]; end: Place } {
  const pitch = chip + APART;
  // About how wide the bar is, for the bends of the bands and for the least of the open rest.
  const wide = (amount: number) => (amount / whole) * middleOf(tier);
  // The last piece leaves the open rest its least width.
  const last = branches.findLast((branch) => isDrawn(branch.steps));
  const taken = gap.state === "open" ? Math.max(0, OPEN.along - wide(gap.rest)) : 0;
  const least = 2;
  // How wide it is at least, for what must not be covered.
  const starts = pushed(branches, (amount) => (amount / whole) * TIERS[tier]!, {
    cut: CUT.along,
    least,
  });
  const late = bends(
    branches.map((branch, index) => ({
      start: wide(branch.from),
      end: isSized(branch) ? wide(branch.to) : wide(branch.from) + THREAD,
      to: index * pitch + chip / 2,
    })),
    REACH.along,
  );
  const drawn = branches.map((branch, index): Drawn => {
    const from = { share: branch.from / whole, px: starts[index]! };
    const to = { share: branch.to / whole, px: branch === last ? -taken : 0 };
    const lit = { share: (branch.from + branch.lit) / whole, px: 0 };
    const centre = fixed(index * pitch + chip / 2);
    // As wide as its stretch, but never past the straight part of its chip.
    const half = `clamp(0.75px, ${fixed(((branch.to - branch.from) / whole) * 50)}%, ${chip / 2 - 12}px)`;
    const [start, end] = late[index]!;
    const part = partOf(branch, wide(branch.to - branch.from));
    const near = `calc(${centre}px - ${half})`;
    return {
      branch,
      piece: { whole: spanOf(from, to, least), lit: spanOf(from, lit, SEEN) },
      band: {
        whole: {
          ...spanOf(from, to, least),
          ...toChip(near, `calc(${centre}px + ${half})`, start, end),
        },
        lit: {
          ...spanOf(from, lit, SEEN),
          ...toChip(
            near,
            `calc(${centre}px - ${half} + max(${SEEN}px, ${fixed(2 * part)} * ${half}))`,
            start,
            start + bentOf(part, wide(branch.to - branch.from)) * (end - start),
          ),
        },
      },
      thread: {
        bar: { ...to, px: THREAD / 2 },
        chip: index * pitch + chip / 2,
        late: (start + end) / 2,
      },
    };
  });
  return { drawn, end: { share: (last?.to ?? 0) / whole, px: last ? -taken : 0 } };
}
