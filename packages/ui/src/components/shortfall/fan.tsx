"use client";

import { Toggle } from "@base-ui/react/toggle";
import type { ComponentProps, CSSProperties } from "react";

import { fixed } from "@/internal/chart/fixed";
import type { PlotScale } from "@/internal/chart/plot-aside";
import { swatchShape } from "@/internal/chart/swatch";
import { lineCount, tabular, textWidth } from "@/internal/text-width";
import { cn } from "@/lib/cn";

import {
  APART,
  BAR,
  type Branch,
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
import {
  band,
  bends,
  bentOf,
  beside,
  css,
  type Edge,
  loose,
  type Place,
  px,
  stretch,
  type Way,
} from "./shapes";
import { StepList } from "./step-list";
import {
  Amount,
  Brings,
  Ends,
  Figure,
  GoalMark,
  GoalName,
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
/** How far a band runs on under its chip, whose round would else leave its corners open. */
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
  const over = { ...useReadsOver(branch), ...useReadsFocus(branch) };
  useReadToTheEnd(branch.key);
  const lit = picked.length > 0;
  const only = steps[0]!;
  if (kind === "one") {
    return (
      <Toggle
        data-slot="shortfall-chip"
        pressed={lit}
        onPressedChange={() => view.toggle(only.key)}
        aria-label={`${only.name}, ${spoken(view, steps)}`}
        render={<Chip lit={lit} />}
        {...over}
      >
        {only.value === null ? (
          <i className="font-normal">{words.unknown}</i>
        ) : (
          <Amount view={view} value={only.value} far />
        )}
      </Toggle>
    );
  }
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

/** A branch as it is drawn: its stretch of the bar, and its band. */
type Drawn = {
  branch: Branch;
  from: Place;
  to: Place;
  /** How far its lit part reaches, from its start. */
  lit: Place;
  /** The least it is wide, so what brings anything is seen. */
  least: number;
  /**
   * The edges of its band, and of the part of it that is lit where only some of its steps are. A branch
   * nobody can size has no band, but a line (`thread`).
   */
  edges: readonly [Edge, Edge];
  litEdges: readonly [Edge, Edge];
  /** Where the line of a branch nobody can size runs: from the bar to its chip, and how late it bends. */
  thread: { bar: Place; chip: number; late: number };
};

/**
 * How much of a branch is lit: all of a picked step, and in the rest what its picked ones bring, but
 * never less than is seen in its `width`.
 */
function partOf({ kind, from, to, lit, picked }: Branch, width: number): number {
  if (kind === "one") return Number(picked.length > 0);
  return lit > 0 ? Math.min(1, Math.max(lit / (to - from), SEEN / width)) : 0;
}

const layer = "pointer-events-none absolute inset-0";

type BandsProps = {
  view: View;
  drawn: readonly Drawn[];
  /** How far the bands run, in px. */
  reach: number;
  way: Way;
};

/** The bands, in a box from under the bar's edge to under the chips. */
function Bands({ drawn, ...props }: BandsProps) {
  return drawn.map((one) => {
    const { branch, thread } = one;
    if (isDrawn(branch.steps)) return <Band key={branch.key} drawn={one} {...props} />;
    if (isSized(branch)) return null;
    // It cannot be moved to another place, so a new line comes in where it has to be.
    const place = `${branch.key} ${thread.bar.share} ${thread.bar.px} ${thread.chip}`;
    return <Thread key={place} drawn={one} {...props} />;
  });
}

/** How far a line runs on under its chip, so that no dash ends beside it. */
const UNDER_CHIP = 4;

/**
 * The band of steps nobody can size: a dashed line, as thin all along. A lying one is as wide as from
 * its place on the bar to its chip, which only CSS knows; so it is drawn to both sides, and the one
 * that would run the other way has no width.
 */
function Thread({
  view,
  drawn: {
    branch,
    thread: { bar, chip, late },
  },
  reach,
  way,
}: Omit<BandsProps, "drawn"> & { drawn: Drawn }) {
  const entrance = useEntrance(view);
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
    <>
      {draw(0, 100, loose(bar), `${fixed(chip)}px - ${loose(bar)}`)}
      {draw(100, 0, `${fixed(chip)}px`, `${loose(bar)} - ${fixed(chip)}px`)}
    </>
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
function Band({
  view,
  drawn: { branch, edges, litEdges },
  reach,
  way,
}: Omit<BandsProps, "drawn"> & { drawn: Drawn }) {
  const entrance = useEntrance(view);
  const shape = ([first, second]: readonly [Edge, Edge]) => {
    const { bent, straight } = band(first, second, { reach: reach + 1, past: PAST, way });
    return { "--bent": bent, "--straight": straight } as CSSProperties;
  };
  const on = branch.picked.length > 0;
  const read = useReading(view)?.key === branch.key;
  const whole = branch.kind === "one" && on;
  return (
    <>
      <span
        data-slot="shortfall-band"
        data-lit={whole || undefined}
        className={cn(
          layer,
          "pointer-events-auto shortfall-band",
          moves,
          entrance,
          bandPaint(whole, read),
        )}
        style={shape(edges)}
        {...useReadsOver(branch)}
      />
      {branch.kind === "rest" && on && branch.lit > 0 && (
        <span
          data-slot="shortfall-band"
          data-lit=""
          className={cn(layer, "shortfall-band", moves, bandPaint(true, read))}
          style={shape(litEdges)}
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
  branch,
  width,
  at: [x, y],
}: {
  view: View;
  branch: Branch;
  width: number;
  /** Its upper left corner, in px. */
  at: readonly [x: number, y: number];
}) {
  return (
    <span
      className={cn(
        "group/chip pointer-events-auto absolute top-0 left-0",
        travels,
        useEntrance(view),
      )}
      style={{ width, translate: `${x}px ${y}px` }}
    >
      <span
        aria-hidden
        // It gives way with the chip when that is pressed, or the band would end beside it.
        className="absolute -inset-px rounded-full bg-(--surface-below) transition-[scale] spring-seat motion-safe:group-active/chip:scale-94 motion-safe:group-active/chip:spring-snap forced-colors:hidden"
      />
      <BranchChip view={view} branch={branch} />
    </span>
  );
}

/**
 * The pieces of the bar, each cut out of a box as large as all of it, over the open stretch. What
 * parts one from the next is a cut of the ground at its end, so while pieces move there is no hole.
 *
 * What is kept when the data changes is the places, not the steps, and one more place without a size
 * closes the pile (`end`): a piece that is new grows out of the pile's end, and one that is gone
 * closes there, instead of standing apart from the others while these move.
 */
function Pieces({
  view,
  drawn,
  end,
  way,
}: {
  view: View;
  drawn: readonly Drawn[];
  end: Place;
  way: Way;
}) {
  const places = drawn.filter(({ branch }) => isDrawn(branch.steps));
  const last = { branch: nothing, from: end, to: end, lit: end, least: 0 };
  return [...places, last].map((place, index) => (
    <Piece key={index} view={view} place={place} way={way} />
  ));
}

/** What stands at the pile's end: a place without a step. */
const nothing: Branch = { key: "", kind: "one", steps: [], picked: [], from: 0, to: 0, lit: 0 };

function Piece({
  view,
  place: { branch, from, to, lit, least },
  way,
}: {
  view: View;
  place: Pick<Drawn, "branch" | "from" | "to" | "lit" | "least">;
  way: Way;
}) {
  const on = branch.picked.length > 0;
  const whole = branch.kind === "one" && on;
  const read = useReading(view)?.key === branch.key;
  const some = branch !== nothing;
  const cut = some ? CUT[way] : 0;
  return (
    <>
      <span
        className={cn(layer, moves, "bg-(--surface-below) forced-colors:bg-[Canvas]")}
        style={{
          clipPath: stretch(from, { ...to, px: to.px + cut }, way, { least: least + cut }),
        }}
      />
      <span
        data-slot={some ? "shortfall-piece" : undefined}
        data-lit={whole || undefined}
        className={cn(
          layer,
          "pointer-events-auto",
          moves,
          whole ? litPaint : quietPaint(read, "bg-line"),
        )}
        style={{ clipPath: stretch(from, to, way, { least }) }}
        {...useReadsOver(branch)}
      />
      {branch.kind === "rest" && on && branch.lit > 0 && (
        <span
          data-slot="shortfall-piece"
          data-lit=""
          className={cn(layer, moves, litPaint)}
          style={{ clipPath: stretch(from, lit, way, { least: SEEN }) }}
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
      <span className={cn("text-pretty", near ? "line-clamp-2" : "line-clamp-3")}>
        {named[0]!.name}
      </span>
    );
  if (named.length === 2 && named.every(({ name }) => textWidth(name, TYPE.xs) <= NAMES - 8))
    return named.map(({ key, name }) => (
      <span key={key} className="block truncate">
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
    const edge = (at: number, chipAt: number, lateness: number): Edge => ({
      bar: css(px(at)),
      chip: loose(px(chipAt)),
      late: lateness,
    });
    const lower = edge(foot, meets + half, end);
    return {
      branch,
      from: up(foot),
      to: up(top),
      lit: up(litTop),
      least: 0,
      edges: [edge(top, meets - half, start), lower],
      litEdges: [
        edge(litTop, meets + half - Math.max(SEEN, part * 2 * half), end + bent * (start - end)),
        lower,
      ],
      thread: { bar: px(rim - THREAD / 2), chip: meets, late: (start + end) / 2 },
    };
  });
  const open = gap.state === "open";
  return (
    <div data-slot="shortfall-fan" className="relative" style={{ height, width, maxWidth: "100%" }}>
      <div
        aria-hidden
        className="absolute inset-y-0"
        style={{ left: BAR.up - 1, width: reach + 1 + PAST }}
      >
        <Bands view={view} drawn={drawn} reach={reach} way="up" />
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
        <Pieces view={view} drawn={drawn} end={up(rim)} way="up" />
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
        {fan.placed.map((branch) => (
          <PlacedChip
            key={branch.key}
            view={view}
            branch={branch}
            width={chip}
            at={[chips, branch.centre - CHIP / 2]}
          />
        ))}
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
          <span className="min-w-0 text-pretty">{step.name}</span>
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
  // One layout for every width step: they differ anyway, and so none changes its place with new data.
  return TIERS.map((width, tier) => {
    // All that is missing stands under the goal's mark, after the chips, where that costs them little:
    // no step loses its own chip for it while all have one.
    const most = lyingFan(gap, steps, picked, width, chip);
    const fewer = lyingFan(gap, steps, picked, width, chip, missing);
    const goal =
      saysMissing(view) &&
      fewer.length * (chip + APART) - APART + missing <= width &&
      (fewer.length === most.length ||
        (fewer.length >= CHIPS_BESIDE && most.some(({ kind }) => kind === "rest")));
    // The figure beside the names, so it keeps its place whatever is picked, or else on its own line.
    const room = width - 20 - NAMES_BESIDE;
    const first = restLine(view, room, !goal);
    const beside = first !== undefined && first.split === undefined && first.wide <= room;
    const line = beside ? first : restLine(view, width, !goal);
    return (
      <div
        key={width}
        data-slot="shortfall-fan"
        data-tiers={tier}
        className="shortfall-tiers flex-col gap-2.5"
      >
        <LyingBar
          view={view}
          branches={goal ? fewer : most}
          chip={chip}
          width={middleOf(tier)}
          narrowest={width}
          goal={goal}
        />
        <div
          className={cn(
            "flex items-baseline justify-end gap-x-5 gap-y-1 text-sm",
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
      </div>
    );
  });
}

function LyingBar({
  view,
  branches,
  chip,
  width,
  narrowest,
  goal,
}: {
  view: View;
  branches: readonly Branch[];
  chip: number;
  /** About how wide the bar is, for the bends of the bands and for the least of the open rest. */
  width: number;
  /** How wide it is at least, for what must not be covered. */
  narrowest: number;
  /** Whether all that is missing stands under the goal's mark. */
  goal: boolean;
}) {
  const { gap } = view;
  const whole = Math.max(gap.missing, gap.total) || 1;
  const pitch = chip + APART;
  const wide = (amount: number) => (amount / whole) * width;
  // The last piece leaves the open rest its least width.
  const last = branches.findLast((branch) => isDrawn(branch.steps));
  const taken = gap.state === "open" ? Math.max(0, OPEN.along - wide(gap.rest)) : 0;
  const least = 2;
  const starts = pushed(branches, (amount) => (amount / whole) * narrowest, {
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
    const first: Edge = { bar: css(from), chip: `calc(${centre}px - ${half})`, late: start };
    return {
      branch,
      from,
      to,
      lit,
      least,
      edges: [
        first,
        {
          bar: `max(${css(to)}, ${beside(from, `${least}px`)})`,
          chip: `calc(${centre}px + ${half})`,
          late: end,
        },
      ],
      litEdges: [
        first,
        {
          bar: `max(${css(lit)}, ${beside(from, `${SEEN}px`)})`,
          chip: `calc(${centre}px - ${half} + max(${SEEN}px, ${fixed(2 * part)} * ${half}))`,
          late: start + bentOf(part, wide(branch.to - branch.from)) * (end - start),
        },
      ],
      thread: {
        bar: { ...to, px: THREAD / 2 },
        chip: index * pitch + chip / 2,
        late: (start + end) / 2,
      },
    };
  });
  return (
    <div
      className="relative"
      style={{ height: branches.length > 0 ? BAR.along + REACH.along + CHIP : BAR.along }}
    >
      <div aria-hidden className="absolute inset-x-0 bottom-0" style={{ top: BAR.along - 1 }}>
        <Bands view={view} drawn={drawn} reach={REACH.along} way="along" />
      </div>
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 overflow-hidden rounded-[2px]"
        style={{ height: BAR.along }}
      >
        {(gap.state === "open" || gap.total === 0) && <span className={cn(layer, moves, trough)} />}
        <Pieces
          view={view}
          drawn={drawn}
          end={{ share: (last?.to ?? 0) / whole, px: last ? -taken : 0 }}
          way="along"
        />
      </div>
      {/* A goal that lies before the end is not on this bar. */}
      {isAhead(gap) && <LyingGoalMark at={gap.missing / whole} className="-top-1 h-4" />}
      {goal && (
        <div
          // On the ground itself, whatever box of a band lies under it.
          className="absolute right-0 bottom-0 flex items-center bg-(--surface-below) text-sm text-fg-muted"
          style={{ height: CHIP }}
        >
          <Missing view={view} />
        </div>
      )}
      {branches.map((branch, index) => (
        <PlacedChip
          key={branch.key}
          view={view}
          branch={branch}
          width={chip}
          at={[index * pitch, BAR.along + REACH.along]}
        />
      ))}
    </div>
  );
}
