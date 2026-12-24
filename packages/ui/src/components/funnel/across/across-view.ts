import type { ReactNode } from "react";

import { drawn } from "@/internal/drawn";
import { numberFormatter } from "@/lib/format";
import type { Messages } from "@/locale/messages";

import { flowShares, rateText } from "../flow";
import type { FunnelRiverProps, FunnelRiverStep } from "../funnel-river";
import { type FunnelMark, stepKey } from "../funnel-steps";
import { unnamedPart } from "../river";
import { figureOf, noShareOf, rateWordsOf } from "../river-lit";
import type { Linked } from "../river-name";
import {
  coursesOf,
  type PlanFlow,
  type PlanStep,
  sourceOf,
  stretchesOf,
  unnamedLoss,
} from "./across-plan";
import type { LossTone, RiverPart } from "./across-water";

/**
 * What a `FunnelRiver` that runs across says, apart from where it stands: its props read once, for
 * the figure that runs across and for the one that runs down in its place. Plain functions.
 */

/** What a stream leads from or to: its name, its count, and the small lines under them. */
export type LaneView = {
  key: string;
  /** Its name. Of who left it is the reason, or that they did not go on; none where that has no word. */
  of: Linked | null;
  /** What is written as its count, or the word for one nobody knows (`isWord`). */
  count: ReactNode;
  isWord?: boolean;
  /** Nobody can judge this part of the end. */
  isUnknown?: boolean;
  tone?: LossTone | undefined;
  remark: ReactNode;
  /** Under the name of a door that does not join: that it is not counted in the river. */
  apart?: string | undefined;
  /** The share of a door that reached the second step. */
  kept?: string | null;
  /** What a part of the end brings or costs. */
  figure?: ReactNode;
};
/** A door, or a part of what the last step falls into. */
export type EndView = LaneView & { of: Linked; part: RiverPart };
export type LossView = LaneView & { value: number; waits: boolean };
/** Who left at a line, by the column they do so in. */
export type LossesView = { column: number; step: number; label: string; losses: LossView[] };

/** A line under a step's figures: what it is a mark of, by its `label`, or its remark. */
export type NoteView = { key: string; words: ReactNode; mark?: FunnelMark & { label: string } };

export type StepView = {
  key: string;
  part: RiverPart;
  of: Linked;
  value: number | null;
  /** That count as it is written, for how much room it needs. */
  written: string | null;
  figure: ReactNode;
  isUnknown: boolean;
  change: ReactNode;
  detail: ReactNode;
  notes: NoteView[];
  /** What assistive tech hears where no share leads into it. */
  noShare: string | null;
};

/** The way on from one step to the next one counted: its share stands in the column it leaves. */
export type WayView = {
  column: number;
  /** The step it leads into, by its key and its name. */
  into: string;
  name: string;
  share: string;
  /** What it is a share of; seen where a reader would take another step for it. */
  words: string;
  isApart: boolean;
  change: ReactNode;
  mark: FunnelMark | undefined;
};

/** Steps in a row that wait for the same: the word is said once over all of them. */
export type SilentView = { from: number; many: number };

export type RiverView = {
  doors: EndView[];
  steps: StepView[];
  ways: WayView[];
  /** The columns nobody has counted: each stretch, and in it what is said once. */
  stretches: SilentView[];
  silent: SilentView[];
  losses: LossesView[];
  ends: EndView[];
  /** What stands over the parts of the end: what their figures are, and that figure for all of them. */
  endsHead: { name: string | undefined; figure: ReactNode } | null;
  /** What the doors' shares are the share until, said over them. */
  through: string | null;
  labels: { doors: string; ends: string; until: (step: string) => string; goOn: string };
  /** The numbers alone. The room words need is another across the river than down it. */
  flow: (room: (loss: LossView) => number) => PlanFlow;
};

type Said = Pick<
  FunnelRiverProps,
  "data" | "ends" | "format" | "locale" | "rateLabels" | "mark" | "words"
> &
  Required<Pick<FunnelRiverProps, "doors" | "rate">>;

/** Whether a step says itself that it is no part of the one before. */
const opensAnew = ({ rate }: FunnelRiverStep) => rate === false || rate === null;
/**
 * Whether a new count begins at a step: it says so, or one right before it does that is not counted,
 * or the one before counts nobody.
 */
const isFresh = (steps: readonly FunnelRiverStep[], at: number) => {
  const { rate } = steps[at]!;
  if (opensAnew(steps[at]!) || (rate === undefined && steps[at - 1]?.value === false)) return true;
  for (let before = at - 1; steps[before]?.value === null; before -= 1) {
    if (opensAnew(steps[before]!)) return true;
  }
  return false;
};

export function readRiver(
  { doors, data, ends, format, locale, rate, rateLabels, mark, words }: Said,
  charts: Messages["charts"],
): RiverView {
  const number = (value: number) => numberFormatter(locale, format).format(value);
  const word = words?.unknown ?? charts.countUnknown;
  const share = (part: number, whole: number) =>
    whole > 0 ? rateText(part / whole, locale!) : null;
  const shownDoors = doors.filter((door) => door.data.length > 0);

  // --- the steps -----------------------------------------------------------------------------------

  const counted = data.map(({ value, width, deep }, at) => ({
    value,
    width,
    deep,
    isFresh: at === 0 || isFresh(data, at),
    left: [],
  }));
  const courses = coursesOf(counted);
  const stretches = stretchesOf(courses);
  const n = data.length;
  /** The step that is counted again after one nobody has counted, or the last one there. */
  const closesAt = (at: number) => {
    const stretch = stretchAt({ stretches }, at);
    return stretch ? Math.min(n - 1, stretch.from + stretch.many) : at;
  };
  // Who left at a step that is not counted is missing from the next one that is: all of them leave
  // at one line, and are named there together.
  const leaving = data.map((_, at) =>
    data.flatMap(({ left = [] }, from) =>
      closesAt(from) === at ? left.map((loss) => ({ loss, from })) : [],
    ),
  );
  const plain: PlanStep[] = counted.map((step, at) => ({
    ...step,
    left: leaving[at]!.map(({ loss: { value, waits } }) => ({ value, waits, words: 0 })),
  }));

  // Nobody can say a share of a step that is not counted: the next one's is of the last one known.
  const known = data.flatMap((step, at) => (step.value === null ? [] : [{ step, at }]));
  const kept = new Map(
    flowShares(
      known.map(({ step: { value, rate: own }, at }) => ({
        value,
        rate: own === undefined && data[at - 1]?.value === null && isFresh(data, at) ? false : own,
      })),
      rate,
    ).map(({ share, of }, index) => [
      known[index]!.at,
      { share, of: of === null ? null : known[of]!.at },
    ]),
  );

  /** Those a step brings itself, which are of the one right before it, known or not. */
  const handed = flowShares(data, rate);

  /** Who the first step counts beyond the doors. */
  const read = (all: readonly FunnelRiverStep[]) =>
    all.map((step) => ({ key: stepKey(step), value: step.value }));
  const beyond = unnamedPart(
    shownDoors.map((door) => ({ steps: read(door.data), joins: door.joins !== false })),
    { steps: read(data) },
  );

  const ways: WayView[] = [];
  const steps = data.map((step, at): StepView => {
    const key = stepKey(step);
    const own = drawn(step.figure);
    const { isUnknown, figure } = figureOf(step, own, word);
    // Its share may be known from elsewhere (`rate`), also where a count is not.
    const isHanded = step.value === null || typeof step.rate === "number";
    const passed = (isHanded ? handed[at] : kept.get(at)) ?? { share: null, of: null };
    // Of those who wait, some may still go on: while nobody has, nought is no share of them.
    const isOpen = step.value === 0 && leaving[at]!.some(({ loss }) => loss.waits);
    const marked =
      mark !== undefined && mark.door === undefined && mark.step === key ? mark : undefined;
    // Two in a row are said as one: over them stands the share of the one that is counted again.
    const isWithin = (stretchAt({ stretches }, at)?.from ?? at) < at;
    const isShared = at > 0 && passed.share !== null && !isOpen && !isWithin;
    if (isShared) {
      const { isApart, rateWords } = rateWordsOf(data, at, passed, rate, {
        words,
        rateLabels,
        charts,
      });
      ways.push({
        column: stretches.find(({ from, many }) => from + many === at)?.from ?? at - 1,
        into: key,
        name: step.name,
        share: rateText(passed.share!, locale!, step.rateDecimals),
        // It stands beside the step it is a share of, which „vom Schritt davor“ would mistake.
        words: isApart || rate === "first" || rateLabels !== undefined ? rateWords : "",
        isApart,
        change: step.rateChange,
        mark: marked,
      });
    }
    const notes: NoteView[] = [];
    const usual = step.usual ?? words?.usual ?? charts.usual;
    if (courses[at] === "share" && usual !== "") {
      notes.push({
        key: "width",
        words: `${rateText(Math.max(0, step.width!), locale!)} ${usual}`,
      });
    }
    if (marked) {
      const label = marked.label ?? charts.marked;
      notes.push({ key: "mark", mark: { ...marked, label }, words: marked.note });
    }
    if (at === 0 && words?.rest !== undefined && beyond > 0) {
      notes.push({ key: "rest", words: `${number(beyond)} ${words.rest}` });
    }
    if (drawn(step.remark)) notes.push({ key: "remark", words: step.remark });
    const value = !own && typeof step.value === "number" ? step.value : null;
    return {
      key,
      part: `step ${at}`,
      of: step,
      value,
      written: value === null ? null : number(value),
      figure,
      isUnknown,
      change: step.change,
      detail: step.detail,
      notes,
      noShare:
        at === 0 || isShared || step.value === null ? null : noShareOf(data, at, words, charts),
    };
  });

  // Steps in a row that nobody has counted wait for the same where the same word stands there, and
  // nothing beside it that is said of one of them.
  const isPlain = ({ change, detail }: StepView) => !drawn(change) && !drawn(detail);
  const silent = stretches.flatMap(({ from, many }) => {
    const groups: SilentView[] = [];
    for (let at = from; at < from + many; at += 1) {
      const last = groups.at(-1);
      const [own, before] = [steps[at]!, steps[at - 1]];
      const isSame = before && own.figure === before.figure && isPlain(own) && isPlain(before);
      if (last && isSame) last.many += 1;
      else groups.push({ from: at, many: 1 });
    }
    return groups;
  });

  // --- who left ------------------------------------------------------------------------------------

  const gone = words?.gone ?? charts.gone;
  const minus = (value: number) => (value > 0 ? `\u2212${number(value)}` : number(value));
  const losses = leaving.flatMap((left, step): LossesView[] => {
    const rest = unnamedLoss(plain, step);
    if (left.length === 0 && rest === 0) return [];
    const source = sourceOf(courses, step);
    const before = data[Math.max(0, source)]!.name;
    return [
      {
        column: source < step - 1 ? source + 1 : step,
        step,
        label: (words?.left ?? charts.left)(before),
        losses: [
          ...left.map(({ loss, from }) => ({
            key: `${from} ${loss.key ?? loss.name}`,
            of: loss,
            value: loss.value,
            waits: loss.waits === true,
            count: loss.waits ? number(loss.value) : minus(loss.value),
            remark: loss.remark,
            tone: loss.tone,
          })),
          ...(rest > 0
            ? [
                {
                  key: "",
                  of: gone === "" ? null : { name: gone },
                  value: rest,
                  waits: false,
                  count: minus(rest),
                  remark: undefined,
                },
              ]
            : []),
        ],
      },
    ];
  });

  // --- the two ends of it --------------------------------------------------------------------------

  const doorViews = shownDoors.map((door, at): EndView => {
    const last = door.data.at(-1)!;
    const { value } = last;
    const own = drawn(last.figure);
    const { isUnknown, figure } = figureOf(last, own, word);
    return {
      key: door.key ?? door.name,
      part: `door ${at}`,
      of: { name: door.name, href: last.href, render: last.render },
      count: !own && typeof value === "number" ? number(value) : figure,
      isWord: isUnknown,
      kept: door.kept !== undefined && typeof value === "number" ? share(door.kept, value) : null,
      remark: last.remark,
      apart: door.joins === false ? (words?.notJoined ?? charts.notCounted) : undefined,
    };
  });

  return {
    doors: doorViews,
    steps,
    ways,
    stretches,
    silent,
    losses,
    ends: (ends?.data ?? []).map((end, at) => ({
      key: end.key ?? end.name,
      part: `end ${at}`,
      of: end,
      count: number(end.value),
      figure: end.figure,
      remark: end.remark,
      tone: end.tone,
      isUnknown: end.unknown === true,
    })),
    endsHead:
      ends && ends.data.length > 0 && (drawn(ends.name) || drawn(ends.figure))
        ? { name: ends.name, figure: ends.figure }
        : null,
    through: n > 1 && doorViews.some(({ kept }) => kept !== null) ? data[1]!.name : null,
    labels: {
      doors: words?.doors ?? charts.doors,
      ends: words?.ends ?? charts.ends,
      until: words?.until ?? charts.asFarAs,
      goOn: words?.goOn ?? charts.goOn,
    },
    flow: (room) => ({
      doors: shownDoors.map((door) => {
        const { value } = door.data.at(-1)!;
        return { value: typeof value === "number" ? value : null, joins: door.joins !== false };
      }),
      steps: plain.map((step, at) => ({
        ...step,
        left: (losses.find((each) => each.step === at)?.losses ?? []).map((loss) => ({
          value: loss.value,
          waits: loss.waits,
          words: room(loss),
        })),
      })),
      ends: (ends?.data ?? []).map(({ value, unknown }) => ({ value, unknown })),
    }),
  };
}

/** The steps in a row nobody has counted that a step is one of. */
export const stretchAt = ({ stretches }: Pick<RiverView, "stretches">, at: number) =>
  stretches.find(({ from, many }) => at >= from && at < from + many);

/** Who left at a column's line. */
export const lossesAt = ({ losses }: RiverView, at: number) =>
  losses.find(({ column }) => column === at);
/** The share that stands in a column. */
export const wayAt = ({ ways }: RiverView, at: number) => ways.find(({ column }) => column === at);

/** More steps than a page has room for beside their shares: these stand under the counts then. */
export const isDense = (steps: number) => steps > 5;
