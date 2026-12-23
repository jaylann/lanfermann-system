"use client";

import { ArrowDown02Icon } from "@hugeicons/core-free-icons";
import {
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { Icon } from "@/components/icon/icon";
import { linkVariants } from "@/components/link/link-variants";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { drawn } from "@/internal/drawn";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";
import { numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { flowShares, rateText } from "./flow";
import type { FunnelDoor, FunnelDoorsProps, FunnelDoorsWords } from "./funnel-doors";
import { type FunnelMark, type FunnelStep, markTones, stepKey } from "./funnel-steps";
import { courseOf, type RiverLine, riverLines, type RiverStream, unnamedPart } from "./river";
import { stepId, Water } from "./river-water";

/** A step of a `FunnelRiver`: a funnel's step, and one whose width is not its count. */
export type FunnelRiverStep = Omit<FunnelStep, "value"> & {
  /**
   * How many reached it.
   * - `null`: nobody knows, because the source is away or counts too few. It is no 0: a word stands
   *   in the count's place (`words.unknown`, or a `figure` of its own), the river shows that its
   *   width is not known, and no share is taken of it. Say why in the `remark`.
   * - `false`: it counts nobody. A page that has loaded says how fast, not how many: its `figure`
   *   says so. It stands dry between two streams, and the step after it starts a new count (give it
   *   a `rate` where it is a share all the same). Where nobody knows how fast, see `unknown`.
   */
  value: number | null | false;
  /**
   * Nobody knows the `figure` of a step that counts nobody: the word of a count that is not known
   * stands in its place, in the same look. The water is as without it. Say why in the `remark`. Read
   * only with `value: false`; a count that is not known is `value: null`.
   */
  unknown?: boolean;
  /**
   * How wide the river is here apart from the count: the share, from 0 to 1, of what is usual at this
   * step. For steps with no unit in common (impressions, clicks, visitors), where the width says how
   * well each does and not how many it counts: 1 where as many come as usual, 0.1 where a tenth does,
   * 0 for none. Over 1 it is drawn as 1; one that is no finite number, as where the usual is 0, is as
   * if left out. The share stands under the figure, and one sentence under the river says that a
   * width is that and no amount (`words.usual`, `words.width`).
   *
   * It counts whatever `value` is. Best for every step of a flow: the steps with a count alone keep
   * their one scale, and beside them a tenth of the usual may be wider than a count ten times as large.
   * It is not the way to keep counts of one unit on one scale: that is the river's `oneScale`.
   */
  width?: number;
  /**
   * What this step's `width` is a share of, in place of `words.usual`: „des Vorjahrs“. Empty, the step
   * says no share, neither shown nor heard: a width that is whole because nobody could judge it is
   * not „100 % des Üblichen“. Give such a step a pale `deep`, and say why in the `remark`. The sentence
   * under the river does not follow it: put one that is true of every step there (`words.width`).
   */
  usual?: string;
  /**
   * What stands in the place of the count: „1,8 s“ for a step that counts nobody. For one that is not
   * known it is the word there, in the same muted italics („zu wenige“).
   */
  figure?: ReactNode;
  /**
   * How deep the water's tone is here, from 0 (the ground) to 1 (the full tone). Left out, it deepens
   * from the first step to the last. For a step that has one tone in all of a page's charts, or a pale
   * one where a width says nothing yet. Not under 0.1 there, with `tone="accent"` not under 0.15: the
   * bed under a `width` is the text colour at 0.07, and water about as pale is told from it by its
   * edge alone, as if nothing came.
   */
  deep?: number;
};

/** A door of a `FunnelRiver`: a `FunnelDoors`' door, its steps with all a river's can say. */
export type FunnelRiverDoor = Omit<FunnelDoor, "data"> & { data: readonly FunnelRiverStep[] };

export type FunnelRiverWords = FunnelDoorsWords & {
  /** In the place of a count nobody knows: „nicht bekannt“. */
  unknown?: string;
  /**
   * After a step's `width`, as a percent: „des Üblichen“ („23 % des Üblichen“). Empty for none. One
   * step's own is its `usual`.
   */
  usual?: string;
  /**
   * What a rate is of, in words, where the step right before counts nobody or is not known: „73 %
   * von „Ausgesucht““. With `rate="first"` also where the first one listed counts nobody. It is
   * given the name of the step, which it quotes: a name does not bend to the words before it („von
   * „Besuche““).
   */
  rateOf?: (step: string) => string;
  /**
   * The sentence under a river with widths apart from its counts, which says what they mean: „Die
   * Breite zeigt den Anteil am Üblichen, nicht die Anzahl.“ Put what the reader has to know in place
   * of it (over which days the steps are held against the usual), rather than leaving it empty.
   */
  width?: string;
};

export type FunnelRiverProps = Omit<
  FunnelDoorsProps,
  "doors" | "data" | "layout" | "tone" | "words"
> & {
  /** The doors, each a stream of its own. Left out, the river is the one flow of `data`. */
  doors?: readonly FunnelRiverDoor[];
  /**
   * The flow the doors join, or the only one. Its first step counts all of them; what it counts
   * beyond them widens the river, and `words.rest` names it.
   */
  data: readonly FunnelRiverStep[];
  /**
   * Keeps every count on the one scale, also a first step more than five times everything after it,
   * which is otherwise as wide as there is room, with two waves across it. For a flow whose steps all
   * count the same thing (devices in stock, checked, sold): how little is left of them all is what it
   * says. The small ones may then be no more than threads.
   */
  oneScale?: boolean;
  /** Its own words in place of the locale's. */
  words?: FunnelRiverWords;
  /** `accent` (the default) is Indigo; `neutral` is the text colour, for a flow among others. */
  tone?: "neutral" | "accent";
};

/** One flow of the figure: a door, or the flow the doors join. */
type Flow = {
  id: string;
  name: string;
  /** What assistive tech hears before the name, and after it. */
  lead?: ReactNode;
  after?: ReactNode;
  steps: readonly FunnelRiverStep[];
  mark: FunnelMark | undefined;
};

/** What is said about a step besides its figures; `mark` for the one to look at. */
type Note = { key: string; about: string; words: ReactNode; mark?: FunnelMark };

/** How a count is written, and the word in the place of one nobody knows (as in a `DatabaseView`). */
const countType = "text-lg leading-7 font-medium text-fg tabular-nums";
const unknownType = "py-1 text-base leading-5 text-fg-muted italic";

/** The look of a mark. */
const toneOf = (mark: FunnelMark) => markTones[mark.tone ?? "warning"];

/** How long a step stays lit while the pointer crosses the ground to the next one (ms). */
const GRACE = 140;
/** How long the river pours in (ms), and how far into it the water reaches a share of its way. */
const POUR = 1100;
const pouredTo = (share: number) => Math.round(POUR * (1 - Math.sqrt(1 - share)));

/** The step the pointer or the keyboard's focus is on, in the figures or in the water. */
function useLit() {
  const [lit, setLit] = useState<string | null>(null);
  const letGo = useRef(0);
  useEffect(() => () => window.clearTimeout(letGo.current), []);
  const point = (target: EventTarget | null) => {
    const step =
      target instanceof Element
        ? (target.closest("[data-step]")?.getAttribute("data-step") ?? null)
        : null;
    window.clearTimeout(letGo.current);
    if (step !== null) setLit(step);
    else letGo.current = window.setTimeout(() => setLit(null), GRACE);
  };
  return {
    lit,
    pointing: {
      onPointerOver: (event: PointerEvent) => {
        if (event.pointerType === "mouse") point(event.target);
      },
      onPointerLeave: () => point(null),
      onFocus: (event: FocusEvent) => point(event.target),
      onBlur: () => point(null),
    },
  };
}

const JOINED = "joined";

/**
 * A flow as a river that runs from top to bottom: each door a stream as wide as its count, all on
 * one scale, that join where the doors do; the river narrows from step to step, and every step's
 * figures stand beside it. It takes the doors, steps and words of a `FunnelDoors`, so one can stand
 * in the place of the other; without doors it is one flow, as a `Funnel`.
 *
 * Use it where the amounts matter as much as the shares: how much more comes through one door than
 * through the other, and what is left of both in the end. Where only the shares do, or for a list
 * of flows, take a `Funnel`. The steps are counts of the same days, not the same people, so a step
 * may be larger than the one before it: the river then widens.
 *
 * Two doors stand on either side of the river, equal steps (by `key`, or name) on one line. One
 * flow, or three doors and more, stand beside it, one after the other. A first step more than five
 * times everything after it (impressions before clicks) is too large for the scale: it is as wide
 * as there is room, with two waves across it. Where all steps count the same thing, `oneScale` keeps
 * it on. A share stands where the water narrows to its step; a step without one (`rate: false` or
 * `null`) has none there, and assistive tech hears why.
 *
 * A step may have a width that is not its count (`width`), count nobody (`value: false`) or not be
 * known (`value: null`): see `FunnelRiverStep`. Leave such a step out of the flow only where it says
 * nothing: a source that is away is no 0.
 *
 * Pointing at a step, in the figures or in the water, lights it. Name the river with an
 * `aria-label`: it is a group of ordered lists, a door's each and the joined flow's.
 */
export function FunnelRiver({
  doors = [],
  data,
  format,
  locale: ownLocale,
  rate = "previous",
  rateLabels,
  tone = "accent",
  drawIn = true,
  oneScale = false,
  mark,
  level,
  words,
  className,
  ...props
}: FunnelRiverProps) {
  const id = useId();
  const { messages, tag } = useLocale();
  const { lit, pointing } = useLit();
  const charts = messages.charts;
  const locale = ownLocale ?? tag;

  const doorKey = (door: FunnelRiverDoor) => door.key ?? door.name;
  const shown = doors.filter((door) => door.data.length > 0);
  const flows: Flow[] = [
    ...shown.map((door, index) => ({
      id: `${id}-${index}`,
      name: door.name,
      lead: words?.door ?? charts.door,
      after:
        door.joins === false ? (words?.notJoined ?? charts.notJoined(words?.joined)) : undefined,
      steps: door.data,
      mark: mark !== undefined && mark.door === doorKey(door) ? mark : undefined,
    })),
    {
      id: `${id}-joined`,
      name: words?.joined ?? charts.joined,
      steps: data,
      mark: mark !== undefined && mark.door === undefined ? mark : undefined,
    },
  ];
  const joinedAt = shown.length;
  const beside = shown.length === 2;

  // --- the water ------------------------------------------------------------------------------------

  const read = (steps: readonly FunnelRiverStep[]) =>
    steps.map((step) => ({ ...step, key: stepKey(step) }));
  const from = shown.map((door) => ({ steps: read(door.data), joins: door.joins !== false }));
  const into = { steps: read(data) };
  const lines = riverLines(from, into, beside, oneScale);
  const unnamed = unnamedPart(from, into);
  // Which steps say something else than a count by their width.
  const courses = flows.flatMap((flow) => flow.steps.map(courseOf));
  const hasShare = courses.includes("share");
  const isMixed = hasShare && courses.includes("count");
  /**
   * A full share needs no words to who sees it where another one shows the bed they are held
   * against. Beside counts it would read as the largest, and where all are full nothing says it.
   */
  const showsFull =
    !isMixed &&
    flows.some((flow) => flow.steps.some((step) => courseOf(step) === "share" && step.width! < 1));
  // Where no step has water and none a share to show (nothing is known yet), there is no river:
  // the figures have the room. One that has counted nothing so far keeps its place.
  const isBare =
    !hasShare &&
    courses.some((course) => course !== "count") &&
    lines.every((line) => line.stretches.length === 0);

  // --- the rows of the figure -----------------------------------------------------------------------

  // Each line has a row for its figures and one under it for the shares that come on from there;
  // where the flows stand one after the other, a row for each name as well.
  const heads = shown.length > 0;
  const rows: string[] = beside ? ["auto"] : [];
  const nameRow: number[] = [];
  const figureRow: number[] = [];
  /** The line each step of each flow stands on. */
  const lineOf = flows.map(() => new Map<number, number>());
  lines.forEach((line, at) => {
    const side = line.joined === null ? line.doors.findIndex((step) => step !== null) : joinedAt;
    if (line.joined === null) {
      line.doors.forEach((step, door) => {
        if (step !== null) lineOf[door]!.set(step, at);
      });
    } else lineOf[joinedAt]!.set(line.joined, at);
    const first = line.joined === 0 || line.doors[side] === 0;
    if (!beside && heads && first) {
      rows.push("auto");
      nameRow[side] = rows.length;
    }
    rows.push("auto");
    figureRow[at] = rows.length;
    if (at < lines.length - 1) rows.push("minmax(1.25rem, auto)");
  });

  // --- the figures ----------------------------------------------------------------------------------

  const apart = hasShare
    ? (words?.width ?? (isMixed ? charts.widthsApart : charts.widthApart))
    : "";
  /** A note's words: a mark's after its label, and at the foot after the step they are about. */
  const wordsOf = ({ mark, about, words: said }: Note, atFoot: boolean) => {
    const spoken = said !== undefined && said !== null;
    if (!mark) {
      return (
        <>
          {atFoot && <span className="text-fg-body">{about}: </span>}
          {said}
        </>
      );
    }
    return (
      <>
        <span className={cn("font-medium", toneOf(mark).text)}>
          {mark.label ?? charts.marked}
          {(atFoot || spoken) && ":"}
        </span>
        {atFoot && ` ${about}${spoken ? "," : ""}`}
        {spoken && <> {said}</>}
      </>
    );
  };
  const Name = level === undefined ? "p" : (`h${level}` as const);
  const notes: Note[] = [];
  /** Words in the step's column where that is wide enough, else at the foot of the figure. */
  const inColumn = beside ? "hidden @xl/river:block" : "block";

  const list = (flow: Flow, side: number) => {
    const joined = side === joinedAt;
    if (flow.steps.length === 0) return null;
    const start = beside && !joined ? 1 : (nameRow[side] ?? figureRow[lineOf[side]!.get(0)!]!);
    const last = figureRow[lineOf[side]!.get(flow.steps.length - 1)!]!;
    /** A row of the figure as a line of this flow's own grid. */
    const own = (row: number) => row - start + 1;
    const kept = flowShares(flow.steps, rate);
    // The first door of two stands before the river, its figures set towards the water.
    const before = beside && side === 0;
    return (
      <li
        key={flow.id}
        data-slot={joined ? "funnel-river-joined" : "funnel-river-door"}
        className={cn(
          "grid min-w-0 grid-rows-subgrid",
          // One column: what stands on the same row lies over each other, not beside.
          !(beside && joined) && "grid-cols-1",
          !beside
            ? "col-start-2"
            : joined
              ? "col-span-full grid-cols-subgrid"
              : before
                ? "col-start-1"
                : "col-start-3",
        )}
        style={{ gridRow: `${start} / ${last + 1}` }}
      >
        {heads && (
          <Name
            id={flow.id}
            data-slot="funnel-river-name"
            className={cn(
              "text-sm leading-5 font-medium text-fg",
              beside && joined ? "sr-only" : "col-start-1 row-start-1 pb-2",
              before && "text-end",
              !beside && side > 0 && "pt-3",
            )}
          >
            {flow.lead !== undefined && <span className="sr-only">{flow.lead}: </span>}
            {flow.name}
            {flow.after !== undefined && <span className="sr-only"> ({flow.after})</span>}
          </Name>
        )}
        <ol
          aria-labelledby={heads ? flow.id : undefined}
          className={cn(
            "row-span-full grid min-w-0 grid-rows-subgrid",
            beside && joined ? "col-span-full grid-cols-subgrid" : "col-start-1 grid-cols-1",
          )}
        >
          {flow.steps.map((step, index) => {
            const at = lineOf[side]!.get(index)!;
            const row = figureRow[at]!;
            // Its share stands under the step before it, where the water narrows.
            const { share, of } = kept[index]!;
            const top = share !== null ? figureRow[lineOf[side]!.get(index - 1)!]! + 1 : row;
            const marked = flow.mark?.step === stepKey(step) ? flow.mark : undefined;
            const tones = marked && toneOf(marked);
            const ident = stepId(joined ? JOINED : side, index);
            /** Whether nobody knows what stands here: the count, or a figure in its place. */
            const isUnknown =
              step.value === null || (step.value === false && step.unknown === true);
            const ownFigure = drawn(step.figure);
            const figure = ownFigure
              ? step.figure
              : isUnknown && (words?.unknown ?? charts.countUnknown);
            const course = courseOf(step);
            /** What a width that is no count is a share of: „23 % des Üblichen“. */
            const usual = step.usual ?? words?.usual ?? charts.usual;
            const previous = flow.steps[index - 1];
            /** It counts nobody, or comes after such a step: no share leads into it. */
            const startsAnew = step.value === false || previous?.value === false;
            const isBetween =
              course === "share" && previous !== undefined && courseOf(previous) === "share";
            // The words say which step a rate is of where a reader would take another one for it:
            // under a figure it is no share of, or where the first one listed counts nobody.
            const isApart =
              share !== null &&
              (typeof previous?.value !== "number" ||
                (rate === "first" &&
                  flow.steps.slice(0, of ?? 0).some(({ value }) => value === false)));
            const rateWords =
              isApart && of !== null && (rate === "previous" || of > 0)
                ? (words?.rateOf ?? charts.rateOf)(flow.steps[of]!.name)
                : (rateLabels?.[rate] ??
                  (rate === "first" ? charts.rateFirst : charts.ratePrevious));
            const linked = step.href !== undefined || step.render !== undefined;
            const isJoint = joined && heads && index === 0;
            const about = heads && !joined ? `${step.name} (${flow.name})` : step.name;

            const remarks: Note[] = [];
            if (marked) remarks.push({ key: "mark", about, mark: marked, words: marked.note });
            if (isJoint && words?.rest !== undefined && unnamed > 0) {
              remarks.push({
                key: "rest",
                about,
                words: (
                  <>
                    <span className="text-fg-body tabular-nums">
                      {numberFormatter(locale, format).format(unnamed)}
                    </span>{" "}
                    {words.rest}
                  </>
                ),
              });
            }
            if (drawn(step.remark)) remarks.push({ key: "remark", about, words: step.remark });
            if (beside) notes.push(...remarks.map((n) => ({ ...n, key: `${ident} ${n.key}` })));

            const name = linked
              ? renderAs("a", step.render, {
                  href: step.href,
                  className: cn(
                    linkVariants({ variant: "row" }),
                    "overflow-visible whitespace-normal text-inherit hover:text-fg",
                  ),
                  children: step.name,
                })
              : step.name;
            /** The joined flow's names stand on the other side of the river. */
            const across = beside && joined;
            return (
              <li
                key={stepKey(step)}
                data-slot="funnel-river-step"
                data-marked={marked ? "" : undefined}
                data-step={ident}
                className={cn(
                  "grid min-w-0 grid-rows-subgrid",
                  across ? "col-span-full grid-cols-subgrid" : "col-start-1 grid-cols-1",
                )}
                style={{ gridRow: `${own(top)} / ${own(row) + 1}` }}
              >
                {/* From the figures to the bank, and on through behind the joined river. */}
                <span
                  aria-hidden
                  data-slot="funnel-river-rule"
                  className={cn(
                    "relative h-px self-start bg-line/30 forced-colors:bg-[GrayText]",
                    at > 0 && "-top-px",
                    across ? "col-span-full" : "col-start-1",
                    beside && !joined && (before ? "-me-(--gap)" : "-ms-(--gap)"),
                  )}
                  style={{
                    gridRow: "-2",
                    marginInlineStart: beside
                      ? undefined
                      : `calc(-1 * var(--gap) - ${bankOf(lines[at], joined ? JOINED : side)} * var(--river))`,
                  }}
                />
                {across && (
                  <span
                    data-slot="funnel-river-step-name"
                    className={cn(
                      "col-start-1 min-w-0 pt-2.5 text-end leading-5 wrap-break-word text-fg-body transition-colors spring-settle @max-sm/river:pt-3 @max-sm/river:text-sm @max-sm/river:leading-5",
                      lit === ident && "text-fg",
                    )}
                    style={{ gridRow: "-2" }}
                  >
                    {name}
                  </span>
                )}
                <div
                  className={cn(
                    "flex min-w-0 flex-col pt-2",
                    before ? "items-end text-end" : "items-start",
                    across ? "col-start-3" : "col-start-1",
                  )}
                  style={{ gridRow: "-2" }}
                >
                  {!across && (
                    <span
                      data-slot="funnel-river-step-name"
                      className={cn(
                        "max-w-full text-sm leading-5 wrap-break-word text-fg-muted transition-colors spring-settle",
                        lit === ident && "text-fg",
                      )}
                    >
                      {name}
                    </span>
                  )}
                  <div
                    className={cn(
                      "flex max-w-full flex-wrap items-baseline gap-x-2 leading-7 @xl/river:gap-x-2.5",
                      before && "flex-row-reverse",
                    )}
                  >
                    {!ownFigure && typeof step.value === "number" ? (
                      <RollingNumber
                        // Its digits are boxes side by side: a number reads from the left everywhere.
                        dir="ltr"
                        data-slot="funnel-river-step-count"
                        className={countType}
                        value={step.value}
                        locale={locale}
                        format={format}
                      />
                    ) : (
                      drawn(figure) && (
                        <div
                          data-slot={`funnel-river-step-${isUnknown ? "unknown" : "figure"}`}
                          className={isUnknown ? unknownType : countType}
                        >
                          {figure}
                        </div>
                      )
                    )}
                    {drawn(step.change) && (
                      <span
                        data-slot="funnel-river-step-change"
                        className="text-sm leading-5 whitespace-nowrap"
                      >
                        {step.change}
                      </span>
                    )}
                    {drawn(step.detail) && (
                      <span
                        data-slot="funnel-river-step-detail"
                        className="text-sm leading-5 text-fg-muted tabular-nums"
                      >
                        {step.detail}
                      </span>
                    )}
                  </div>
                  {course === "share" && usual !== "" && (
                    <span
                      data-slot="funnel-river-step-width"
                      className={cn(
                        "text-sm leading-5 text-fg-muted tabular-nums",
                        // The river says these itself: a full one, and a count of 0 in its empty bed.
                        // It cannot say that one is a share of something else than the others are.
                        step.usual === undefined &&
                          ((step.width === 1 && showsFull) ||
                            (step.width === 0 && step.value === 0)) &&
                          "sr-only",
                      )}
                    >
                      {rateText(Math.max(0, step.width ?? 0), locale)} {usual}
                    </span>
                  )}
                  {/* That a count is not known says it of its share as well. */}
                  {index > 0 && share === null && step.value !== null && (
                    <span className="sr-only">
                      {step.rate === false || (step.rate === undefined && startsAnew)
                        ? (words?.noRate ?? charts.rateNone)
                        : (words?.unknownRate ?? charts.rateUnknown)}
                    </span>
                  )}
                  {remarks.map((note) => (
                    // A remark may hold a list: what stands around it takes blocks.
                    <div
                      key={note.key}
                      data-slot={`funnel-river-step-${note.key}`}
                      className={cn("mt-0.5 text-sm leading-5 text-pretty text-fg-muted", inColumn)}
                    >
                      {wordsOf(note, false)}
                    </div>
                  ))}
                </div>
                {share !== null && (
                  <span
                    data-slot="funnel-river-step-rate"
                    className={cn(
                      "row-start-1 flex flex-wrap items-center gap-x-1.5 self-end pt-1.5 pb-1 text-sm leading-4 text-fg-muted",
                      before && "flex-row-reverse text-end",
                      across ? "col-start-3" : "col-start-1",
                    )}
                  >
                    <span
                      className={cn(
                        "flex max-w-full flex-wrap gap-x-1",
                        before && "justify-end",
                        // Between two shares of the usual the river narrows for another reason than
                        // the rate: its words stand there, where they fit on the line.
                        isBetween && !isApart && "h-4 overflow-hidden",
                      )}
                    >
                      <span
                        className={cn(
                          "flex items-center gap-x-1 whitespace-nowrap tabular-nums",
                          tones && cn("font-medium", tones.text),
                        )}
                      >
                        <Icon icon={tones?.icon ?? ArrowDown02Icon} size={13} />
                        {rateText(share, locale, step.rateDecimals)}
                      </span>
                      {/* No words, no gap before them: what follows stands right after the share. */}
                      {rateWords !== "" && (
                        <span
                          data-slot="funnel-river-step-rate-of"
                          className={isApart || isBetween ? undefined : "sr-only"}
                        >
                          {" "}
                          {rateWords}
                        </span>
                      )}
                    </span>
                    {drawn(step.rateChange) && (
                      <span data-slot="funnel-river-step-rate-change" className="whitespace-nowrap">
                        {step.rateChange}
                      </span>
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </li>
    );
  };

  const lists = flows.map(list);

  return (
    <div
      data-slot="funnel-river"
      data-tone={tone}
      data-draw-in={drawIn || undefined}
      role="group"
      className={cn("@container/river min-w-0", className)}
      {...props}
    >
      <div
        className={cn(
          "relative isolate grid gap-x-(--gap)",
          beside
            ? cn(
                "grid-cols-[minmax(0,1fr)_var(--river)_minmax(0,1fr)] [--gap:0.5rem] [--river:4.5rem]",
                "@min-[17rem]/river:[--gap:0.75rem] @min-[17rem]/river:[--river:6.25rem]",
                "@sm/river:[--river:7.75rem] @xl/river:[--gap:1.5rem] @xl/river:[--river:14rem]",
              )
            : cn(
                "grid-cols-[var(--river)_minmax(0,1fr)] [--gap:1rem] [--river:5.5rem]",
                "@2xs/river:[--river:6.5rem] @sm/river:[--river:9rem]",
                "@xl/river:[--gap:1.5rem] @xl/river:[--river:16rem]",
              ),
        )}
        style={{
          gridTemplateRows: rows.join(" "),
          ...(isBare && { "--river": "0px", ...(!beside && { "--gap": "0px" }) }),
        }}
        {...pointing}
      >
        {/* One list of flows, each a list of its steps. The rows are the whole figure's, so what
            stands on one line does so in every one of them. */}
        <ol
          data-slot="funnel-river-list"
          className="col-span-full row-span-full grid grid-cols-subgrid grid-rows-subgrid"
        >
          {lists}
        </ol>
        {!isBare && (
          <div
            aria-hidden
            data-slot="funnel-river-course"
            className={cn(
              "pointer-events-none row-span-full row-start-1 grid grid-rows-subgrid rtl:-scale-x-100",
              beside ? "col-start-2" : "col-start-1",
            )}
          >
            {lines.map((line, at) => (
              <div
                key={at}
                data-slot="funnel-river-row"
                // Every section lies on the one after it.
                style={{
                  gridRow: `${figureRow[at]} / ${figureRow[at + 1] ?? -1}`,
                  zIndex: lines.length - at,
                }}
              >
                <div
                  data-slot="funnel-river-water"
                  style={
                    {
                      "--pour-from": `${pouredTo(at / lines.length)}ms`,
                      "--pour-for": `${pouredTo((at + 1) / lines.length) - pouredTo(at / lines.length)}ms`,
                    } as CSSProperties
                  }
                >
                  <Water line={line} lit={lit} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {notes.length > 0 && (
        <ul
          data-slot="funnel-river-notes"
          className="mt-4 flex flex-col gap-1 text-sm leading-5 text-fg-muted @xl/river:hidden"
        >
          {notes.map((note) => (
            <li key={note.key} className="flex items-start gap-1.5">
              {note.mark && (
                <span className="flex h-5 shrink-0 items-center">
                  <Icon
                    icon={toneOf(note.mark).icon}
                    size={14}
                    className={toneOf(note.mark).text}
                  />
                </span>
              )}
              <div className="min-w-0 text-pretty">{wordsOf(note, true)}</div>
            </li>
          ))}
        </ul>
      )}
      {drawn(apart) && (
        <p
          data-slot="funnel-river-width"
          className="mt-4 text-sm leading-5 text-pretty text-fg-muted"
        >
          {apart}
        </p>
      )}
    </div>
  );
}

/** How far a stream's bank towards the figures is from them, as a share of the river. */
function bankOf(line: RiverLine | undefined, stream: RiverStream): number {
  const band =
    line?.stretches.find((each) => each.stream === stream)?.from ??
    line?.beds.find((each) => each.stream === stream)?.band;
  return band ? Math.max(0, Math.round((1 - band[1]) * 1e4) / 1e4) : 0;
}
