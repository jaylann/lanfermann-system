import { amountOf } from "../flow";
import { countOf, courseOf, deepOf, isWater, type RiverCourse, type RiverStep } from "../river";
import { type Band, type Fall, past, px, THREAD, wideOf } from "./across-shape";

/**
 * How a `FunnelRiver` with `direction="across"` runs, apart from its markup: how wide each stream is,
 * where the doors join, who falls out of the river at which line and what the last step opens into.
 * Everything is in whole px across the river, so that no edge is drawn half on a pixel. Plain
 * functions, tested on numbers; the outlines they lead to are in `across-shape.ts`.
 */

/** How high the river is where the most of it runs, in px, and how wide running down. */
export const HIGH = 200;
export const WIDE = 82;
/** How far the river's words stand from its lines, and those of one who leaves from the next. */
export const INNER = 12;
export const BESIDE = 20;
/** How far under the river those who leave land, and their words begin. */
const DROP = 36;
/** Standing closer: the same, and how far a stream stands from the next one there. */
const [LOW, NEAR] = [28, 10];
/** Running down: how sharp a stream turns off, how far it reaches, and where the first one does. */
export const TURN = 8;
export const REACH = WIDE + 15;
export const LEAVES = 6;
/** The least room over and under a stream that has a row beside its words. */
export const ROW = 5;

/** A way in: how many came, `null` where nobody knows. */
export type PlanDoor = { value: number | null; joins: boolean };
/** Who did not go on: gone, or still waiting. `words`: how wide theirs are, or how high running down. */
export type PlanLoss = { value: number; waits?: boolean | undefined; words: number };
export type PlanStep = Pick<RiverStep, "value" | "width" | "deep"> & {
  /** It starts a new count: what it has less than the step before has not left there. */
  isFresh: boolean;
  left: readonly PlanLoss[];
};
export type PlanEnd = { value: number; unknown?: boolean | undefined };
export type PlanFlow = {
  doors: readonly PlanDoor[];
  steps: readonly PlanStep[];
  ends: readonly PlanEnd[];
};

const sum = (values: readonly number[]) => values.reduce((all, one) => all + one, 0);

/** The count that fills the river: the most that is anywhere in it. */
function mostOf({ doors, steps }: PlanFlow): number {
  return Math.max(
    0,
    sum(doors.filter(({ joins }) => joins).map(({ value }) => amountOf(value ?? 0))),
    ...doors.map(({ value }) => amountOf(value ?? 0)),
    ...steps.map(countOf),
  );
}

/** One scale for all of it: a count as whole px, and what counts anything is at least a thread. */
export function scaleOf(flow: PlanFlow, full: number): (value: number) => number {
  const most = mostOf(flow);
  return (value) => {
    const amount = amountOf(value);
    return amount > 0 && most > 0 ? Math.max(THREAD, Math.round((amount / most) * full)) : 0;
  };
}

/** What a step says by its width (`courseOf`). */
export const coursesOf = (steps: readonly PlanStep[]): RiverCourse[] => steps.map(courseOf);

/** A stretch of steps, one after the other, that nobody has counted. */
export type Stretch = { from: number; many: number };
export function stretchesOf(courses: readonly RiverCourse[]): Stretch[] {
  const all: Stretch[] = [];
  courses.forEach((course, at) => {
    if (course !== "unknown") return;
    const last = all.at(-1);
    if (last && last.from + last.many === at) last.many += 1;
    else all.push({ from: at, many: 1 });
  });
  return all;
}

/** The step a count is held against: the one before, or the last one known over a stretch that is not. */
export function sourceOf(courses: readonly RiverCourse[], at: number): number {
  let source = at - 1;
  while (source >= 0 && courses[source] === "unknown") source -= 1;
  return source;
}

/**
 * How many went missing before a step beyond those it names: a stream of its own, so that all of a
 * river adds up. None where it starts a new count, or where one of the two is no count.
 */
export function unnamedLoss(steps: readonly PlanStep[], at: number): number {
  const courses = coursesOf(steps);
  const [step, source] = [steps[at], steps[sourceOf(courses, at)]];
  if (!step || !source || step.isFresh) return 0;
  if (typeof step.value !== "number" || typeof source.value !== "number") return 0;
  if (courses[at] !== "count" || courses[sourceOf(courses, at)] !== "count") return 0;
  const named = sum(step.left.map(({ value }) => amountOf(value)));
  return Math.max(0, amountOf(source.value) - amountOf(step.value) - named);
}

/** A row for a stream `wide` px high beside words `words` px high: how far down in it the stream begins. */
export function rowOf(wide: number, words: number, around = 0) {
  const high = Math.max(wide + 2 * around, words);
  return { high, stream: Math.floor((high - wide) / 2) };
}

/**
 * Where two streams touch there is one line and not two side by side: a stream's upper bank is the
 * lower one of the stream over it. One without water has no edge to share and takes both from them.
 * `slices` stand one under the other.
 */
export function shareBanks(slices: readonly Band[], isSolid: (at: number) => boolean): Band[] {
  // One that counts nothing is no neighbour: the two beside it touch each other.
  const drawn = slices.flatMap((band, at) => (wideOf(band) > 0 ? [at] : []));
  return slices.map((band, at): Band => {
    const place = drawn.indexOf(at);
    if (place < 0) return [band[0], band[1]];
    const [before, after] = [drawn[place - 1], drawn[place + 1]];
    const over = before !== undefined && isSolid(before) && slices[before]![1] >= band[0];
    const under = after !== undefined && isSolid(after) && slices[after]![0] <= band[1];
    return [over ? band[0] - 1 : band[0], !isSolid(at) && under ? band[1] + 1 : band[1]];
  });
}

/**
 * A band cut into slices as wide as the values are to each other, in whole px and without a gap.
 * What counts anything keeps a thread; the larger ones make room for it.
 */
export function cut([from, to]: Band, values: readonly number[]): Band[] {
  const amounts = values.map(amountOf);
  const all = sum(amounts);
  if (all <= 0) return values.map((): Band => [from, from]);
  const room = to - from;
  const own = amounts.map((value) => (value / all) * room);
  const isThin = own.map((wide) => wide > 0 && wide < THREAD);
  const short = sum(own.map((wide, at) => (isThin[at] ? THREAD - wide : 0)));
  const rest = sum(own.filter((_, at) => !isThin[at]));
  // In a river that is a thread itself there is no room to make.
  const fits = rest > short * 2;
  let reached = from;
  return own.map((wide, at): Band => {
    const size = !fits ? wide : isThin[at] ? THREAD : wide * (1 - short / rest);
    const slice: Band = [Math.round(reached), Math.round(reached + size)];
    reached += size;
    return slice;
  });
}

/** The slice an arm leaves from: a thread where the river has no room for one, over its neighbour. */
export const threadOf = ([a, b]: Band, wide: number): Band => [
  Math.min(a, b - Math.min(THREAD, wide)),
  b,
];

/** Who leaves at a line: the slice of the river they are, and where they land. */
export type PlanFall = {
  /** Which of the step's losses it is. */
  loss: number;
  waits: boolean;
  /** Not drawn where the step before has no water they could leave. */
  isDrawn: boolean;
  fall: Fall;
  /** How wide the column of its words is, or how high their row, running down. */
  room: number;
};

/** What lies under a tongue: from bank to bank, and whose light it catches there. */
export type Under = { band: Band; of: "next" | "gone" | "end"; at: number };

/** One section of the river, between its step's line and the next. */
export type PlanSection = {
  from: Band;
  to: Band;
  head: "round" | "flat";
  foot: "tongue" | "square" | "round";
  bends: boolean;
  deep: number;
  under: Under[];
};

export type RiverPlan = {
  courses: RiverCourse[];
  /** How wide the river is from step to step: 0 where nobody is counted or nobody knows. */
  wide: number[];
  sections: (PlanSection | null)[];
  /** The bed of a stretch nobody has counted, by its first step; `share` where the width is one. */
  beds: { from: number; is: "unknown" | "share"; band: Band }[];
  /** By the column they leave in: that of the step they are missed at, or the head of a stretch. */
  falls: { column: number; falls: PlanFall[] }[];
  /**
   * Where the doors join, each its slice, and what follows. Who came through no door has no stream:
   * the river is wider there, and the words say how many they are.
   */
  mouth: { band: Band; slices: Band[]; foot: "tongue" | "square"; under: Under[] } | null;
  /** The slices the last step opens into, and how wide each part is in the end. */
  opens: Band[];
  parts: number[];
  /** How wide each door comes in. */
  ways: number[];
  /** How far under the water's upper edge those who leave land. */
  land: number;
};

/** Who leaves at a column's line. */
export const fallsAt = ({ falls }: RiverPlan, column: number): readonly PlanFall[] =>
  falls.find((each) => each.column === column)?.falls ?? [];

/** Tones: how deep the water of a step, of a way in and of what has left is. */
export const COMING = 0.2;
export const GONE = 0.07;
/** A fault's own colour, where the river has colours. */
export const FAULT = 0.9;

/**
 * How deep each step's tone is: one per section, deeper from step to step as in a river that runs
 * down, and more so the fewer are left. A last step that is still large is therefore no loud slab.
 */
export function depthsOf(steps: readonly PlanStep[]): number[] {
  const courses = coursesOf(steps);
  let last = 0;
  const amounts = steps.map(({ value }, at) => {
    if (courses[at] === "count" && typeof value === "number") last = amountOf(value);
    return last;
  });
  const most = Math.max(0, ...amounts);
  const places = Math.max(1, courses.filter(isWater).length - 1);
  let place = -1;
  return steps.map((step, at) => {
    if (isWater(courses[at])) place += 1;
    const deep = deepOf(step);
    if (deep !== undefined) return deep;
    const gone = most > 0 ? 1 - amounts[at]! / most : 0;
    return 0.25 + 0.28 * (Math.max(0, place) / places) + 0.32 * gone ** 1.5;
  });
}

/** The slices the last step opens into: one under the other, or, `turned`, from the words inwards. */
function opened(band: Band, ends: readonly PlanEnd[], turned: boolean): Band[] {
  const slices = cut(
    band,
    ends.map(({ value }) => value),
  );
  const isSolid = (at: number) => !ends[at]!.unknown;
  if (!turned) return shareBanks(slices, isSolid);
  const mirrored = slices.map(([a, b]): Band => [band[1] - b, band[1] - a]).toReversed();
  return shareBanks(mirrored, (at) => isSolid(ends.length - 1 - at)).toReversed();
}

/** Where those who leave at a line do so, given how they land (`place`). */
function fallsFrom(
  low: number,
  bank: number,
  left: readonly PlanLoss[],
  thick: (value: number) => number,
  place: (
    wide: number,
    loss: PlanLoss,
  ) => Pick<Fall, "at" | "to" | "inner" | "hangs"> & { room: number },
): PlanFall[] {
  const sorted = left
    .map((loss, index) => ({ loss, index, wide: thick(loss.value) }))
    .toSorted((a, b) => a.loss.value - b.loss.value || a.index - b.index);
  // Rounded one by one they may miss the river's bank by a pixel each: the largest makes up for it.
  const largest = sorted.at(-1);
  if (largest) {
    const spare = low - bank - sum(sorted.map(({ wide }) => wide));
    const most = sorted.length * THREAD;
    largest.wide = Math.max(
      largest.wide > 0 ? THREAD : 0,
      largest.wide + Math.max(-most, Math.min(most, spare)),
    );
  }
  let reached = low;
  const slices = sorted.map(({ wide }): Band => {
    // More than there were cannot leave: what is too much of them goes along under the upper edge.
    const thread = Math.min(wide, THREAD);
    const end = reached;
    reached -= wide;
    const start = Math.max(reached, Math.min(1, low - thread), 0);
    return [start, Math.max(start + thread, end)];
  });
  const isSolid = ({ loss, wide }: (typeof sorted)[number]) => low > 0 && wide > 0 && !loss.waits;
  // One under the other, below the water that goes on.
  const under = sorted.toReversed();
  const from = shareBanks([[0, bank], ...slices.toReversed()], (at) =>
    at === 0 ? bank > 0 : isSolid(under[at - 1]!),
  )
    .slice(1)
    .toReversed();
  return sorted.map(({ loss, index, wide }, at) => {
    const { room, ...turn } = place(wide, loss);
    const isDrawn = low > 0 && wide > 0;
    const fall = { from: from[at]!, wide, ...turn };
    return { loss: index, waits: loss.waits === true, isDrawn, fall, room };
  });
}

/**
 * How the river runs: across, across and `close`, where who leaves lands one under another and not
 * side by side, or down.
 */
export type RiverForm = "across" | "close" | "down";

/**
 * The river of a flow, so wide where the most of it runs. Who leaves turns off out of its lower edge
 * (its right one, running down), the fewest first, so no two cross.
 */
export function planRiver(flow: PlanFlow, full: number, form: RiverForm = "across"): RiverPlan {
  const turned = form === "down";
  const { doors, steps, ends } = flow;
  const thick = scaleOf(flow, full);
  const courses = coursesOf(steps);
  const depths = depthsOf(steps);
  const stretches = stretchesOf(courses);
  const n = steps.length;
  const hasWater = (at: number) => isWater(courses[at]);

  const coming = doors.map(({ value, joins }) => (joins ? amountOf(value ?? 0) : 0));
  /** Running down, the arms turn off one beside the other: the last step has room for each. */
  const room = turned ? sum(ends.map(({ value }) => thick(value))) : 0;
  const wide: number[] = [];
  /** What came as far as a line that is not counted. */
  const known = (at: number) => (at >= 0 ? wide[at]! : thick(sum(coming)));
  steps.forEach((step, at) => {
    const { width = 0 } = step;
    if (courses[at] === "share") {
      wide.push(width > 0 ? Math.min(full, Math.max(THREAD, Math.round(width * full))) : 0);
      return;
    }
    const own = thick(countOf(step));
    const most = at === n - 1 && own > 0 ? Math.max(own, Math.min(full, room)) : own;
    // A few who leave are drawn wider than they count: what goes on makes room for them, or they
    // would run under it and come out of the wrong step.
    const [source, left] = [sourceOf(courses, at), step.left.map(({ value }) => thick(value))];
    const isOn =
      !step.isFresh && courses[source] === "count" && own <= thick(countOf(steps[source]!));
    const over = isOn ? most + sum(left) - known(source) : 0;
    const isLittle = over > 0 && over <= THREAD * (left.length + 1);
    wide.push(isLittle ? Math.max(Math.min(own, THREAD), most - over) : most);
  });

  // --- who leaves ----------------------------------------------------------------------------------

  /** What is left of a step after those who are named at a later one nobody has counted. */
  const stays = (source: number, step: number) =>
    Math.max(0, known(source) - sum(steps[step]!.left.map(({ value }) => thick(value))));
  const land =
    Math.max(0, ...wide, thick(sum(coming)), courses.includes("share") ? full : 0) +
    (form === "close" ? LOW : DROP);
  const falls = steps.flatMap(({ left }, step) => {
    if (left.length === 0) return [];
    const source = sourceOf(courses, step);
    const isStretch = source < step - 1;
    const isScaled = (at: number) => at < 0 || courses[at] === "count";
    // Where nobody is counted any more, those who are named still leave what came as far as there.
    const isOpen = courses[step] === "unknown";
    const isDrawn = isScaled(source) && (isOpen || isScaled(step)) && (step > 0 || isStretch);
    // Where more came to the next step than left, the river widens first and they leave its new bank.
    const low = isDrawn ? Math.max(known(source), isStretch ? 0 : wide[step]!) : 0;
    const bank = isDrawn && isOpen ? stays(source, step) : Math.min(low, wide[step]!);
    let x = INNER;
    const placed = fallsFrom(low, bank, left, thick, (own, loss) => {
      // Running down, each has a row of its own beside the water, and leaves where that begins.
      if (turned) {
        const { high, stream } = rowOf(own, loss.words, ROW);
        return { at: past(stream), to: REACH, inner: TURN, room: high };
      }
      const room = Math.max(own, loss.words);
      const at = px(x);
      // The words of each stand under those of the ones behind it, so only its water is in their way.
      if (form === "close") {
        x += own + NEAR;
        return { at, to: 0, hangs: true, inner: INNER, room };
      }
      x += room + BESIDE;
      return { at, to: land, inner: INNER, room };
    });
    return [{ column: isStretch ? source + 1 : step, falls: placed }];
  });
  const fallsOut = (column: number) =>
    falls.find((each) => each.column === column)?.falls.filter(({ isDrawn }) => isDrawn) ?? [];
  const goneAt = (column: number): Under[] =>
    fallsOut(column).flatMap(({ fall, waits, loss }) =>
      waits ? [] : [{ band: fall.from, of: "gone" as const, at: loss }],
    );

  // --- the sections --------------------------------------------------------------------------------

  const opens = opened([0, wide[n - 1] ?? 0], ends, turned);
  /** What stands behind a line: water that goes on, and those who leave there. */
  const under = (at: number, own: number): Under[] => {
    if (at === n) {
      return opens.flatMap((band, end) =>
        wideOf(band) > 0 && !ends[end]!.unknown ? [{ band, of: "end" as const, at: end }] : [],
      );
    }
    const next = hasWater(at) ? Math.min(own, wide[at]!) : 0;
    return [
      ...(next > 0 ? [{ band: [0, next] as Band, of: "next" as const, at }] : []),
      // Who leaves from under the water that goes on has no light of their own there.
      ...goneAt(at).filter(({ band }) => band[1] > next),
    ];
  };
  const footOf = (below: readonly Under[], isOver: boolean) =>
    below.length > 0 ? ("tongue" as const) : isOver ? ("round" as const) : ("square" as const);

  const sections = steps.map((_, at): PlanSection | null => {
    const own = wide[at]!;
    if (own <= 0) return null;
    const next = at < n - 1 && hasWater(at + 1) ? wide[at + 1]! : null;
    // It runs into the next one's width where it widens, or where a new count begins and nobody is
    // said to leave.
    const bends = next !== null && next !== own && (next > own || fallsOut(at + 1).length === 0);
    const to = bends ? next : own;
    const below = under(at + 1, to);
    const isLast = at === n - 1;
    const goesOut = fallsOut(at + 1).length > 0 || (!isLast && courses[at + 1] === "unknown");
    return {
      from: [0, own],
      to: [0, to],
      head: (at === 0 ? sum(coming) > 0 : (wide[at - 1] ?? 0) > 0) ? "flat" : "round",
      foot: footOf(below, !goesOut),
      bends,
      deep: depths[at]!,
      under: below,
    };
  });

  // --- beds, and where the doors join --------------------------------------------------------------

  const beds: RiverPlan["beds"] = [
    ...stretches.map(({ from, many }) => {
      // As wide as what is known to have come through, or as was last known.
      const [before, after] = [from > 0 || sum(coming) > 0 ? known(from - 1) : 0, from + many];
      const through = after < n && hasWater(after) ? wide[after]! : 0;
      const isOpen = after === n && (from === 0 || courses[from - 1] === "count");
      const open = isOpen ? Math.min(before, stays(from - 1, n - 1)) : before;
      const own = open > 0 && through > 0 ? Math.min(open, through) : Math.max(open, through);
      return { from, is: "unknown" as const, band: [0, own] as Band };
    }),
    ...courses.flatMap((course, from) =>
      course === "share" ? [{ from, is: "share" as const, band: [0, full] as Band }] : [],
    ),
  ].filter(({ band }) => wideOf(band) > 0);

  /** A last step whose width is no count has parts of that width, and none on the scale of counts. */
  const isShare = courses[n - 1] === "share";
  const mouthBand: Band = [0, hasWater(0) ? wide[0]! : thick(sum(coming))];
  const mouthUnder: Under[] = hasWater(0)
    ? [{ band: mouthBand, of: "next", at: 0 }]
    : under(0, wideOf(mouthBand));
  const mouth =
    sum(coming) > 0 && wideOf(mouthBand) > 0
      ? {
          band: mouthBand,
          slices: shareBanks(cut(mouthBand, coming), () => true),
          foot: mouthUnder.length > 0 ? ("tongue" as const) : ("square" as const),
          under: mouthUnder,
        }
      : null;

  return {
    courses,
    wide,
    sections,
    beds,
    falls,
    mouth,
    opens,
    parts: isShare
      ? cut(
          [0, wide[n - 1]!],
          ends.map(({ value }) => value),
        ).map(wideOf)
      : ends.map(({ value }) => (wide[n - 1] ? thick(value) : 0)),
    ways: doors.map(({ value }) => thick(value ?? 0)),
    land,
  };
}

/** As wide as streams need to come together, or apart, without a steep bank. */
export function bendWide(from: readonly Band[], to: readonly Band[]): number {
  const far = Math.max(0, ...from.map((band, at) => Math.abs(band[0] - (to[at]?.[0] ?? band[0]))));
  return Math.round(Math.min(132, Math.max(56, far * 1.1 + 20)));
}
