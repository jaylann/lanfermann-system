import { drawn } from "@/internal/drawn";

import { bendWide, BESIDE, fallsAt, INNER, type RiverPlan, rowOf } from "./across-plan";
import type { Band } from "./across-shape";
import {
  countWide,
  longestIn,
  longestOf,
  longestWord,
  nameWide,
  noteWide,
  stackedWide,
  stackHigh,
  textWide,
  TYPE,
  wordsHigh,
} from "./across-text";
import {
  isDense,
  type LaneView,
  type RiverView,
  type SilentView,
  type StepView,
  stretchAt,
  wayAt,
  type WayView,
} from "./across-view";

/**
 * How the figure that runs across is cut, and how wide it has to be for its words: under that the
 * river runs down. Plain functions; what they say of words is reckoned from their letters
 * (`across-text.ts`), never measured.
 */

/** Between two doors, and between two parts of the end, in px. */
export const [DOORS_GAP, ENDS_GAP] = [8, 10];
/** How wide a door's or a part's name gets before it wraps, in px. */
export const LANE = 184;
/** What stands beside words in the figure's classes: `ps-3 pe-2.5`, and `gap-x-4` before a figure. */
const [PAD, GAP] = [22, 16];
/** What is gone of it for a name: half the gap to a door's count, and what stands after an arm. */
const [DOOR, END] = [6, 18];
/**
 * In the closer form (`across-close.tsx`): how wide a name at either end gets, what stands beside it
 * (`pe-2.5`, `ps-2.5`), how wide the arms are, and the least and the most the doors' streams are.
 */
const [SLIM, EDGE, ARMS, JOINS] = [92, 10, 40, [44, 56]] as const;
/** A stream no wider than this is drawn as wide on its slant as on the level. */
export const THIN = 16;

type Row = {
  high: number;
  /** Where it begins, from the figure's upper edge. */
  top: number;
  /** How far its words reach over the figure's upper edge, so that its stream begins at it. */
  lift: number;
  stream: number;
  band: Band;
};

/**
 * The rows at one end of the river: how high each is, and where in it its stream begins. The first
 * one's words may reach `most` px over the figure's upper edge, or stand `lead` px under it.
 */
function rowsOf(
  lanes: readonly LaneView[],
  wide: readonly number[],
  {
    gap,
    most,
    lead = 0,
    room,
    close,
  }: { gap: number; most: number; lead?: number; room: number; close: boolean },
): Row[] {
  let top = lead;
  return lanes.map((lane, at) => {
    const own = wide[at]!;
    const under = typeof lane.kept === "string" ? 1 : 0;
    const words = close ? stackHigh(lane, room) : wordsHigh(lane, room, under);
    const { high, stream } = rowOf(own, words);
    const lift = at === 0 && own > 0 ? Math.min(stream, most) : 0;
    const band: Band = [top + stream - lift, top + stream - lift + own];
    const row = { high, top, lift, stream: stream - lift, band };
    top += high - lift + gap;
    return row;
  });
}

/**
 * How wide the words at one end of the river get before they wrap, and what of it is a name's. In the
 * closer form a name stands over its count, and no word of it is broken. `head`: how wide what stands
 * over them is.
 */
function laneOf(lanes: readonly LaneView[], close: boolean, beside: number, head = 0) {
  if (!close) return { wide: LANE, room: LANE - beside };
  const room = Math.max(
    head - EDGE,
    0,
    ...lanes.map((lane) =>
      Math.max(Math.min(SLIM, nameWide(lane)), longestIn(lane), stackedWide(lane)),
    ),
  );
  return { wide: room + EDGE, room };
}

/**
 * How the figure is cut: its columns, and the rows at either end of the river. `close`: for a narrower
 * place, where shares stand under their counts, names over theirs, and who leaves lands one under
 * another.
 */
export function layoutOf(view: RiverView, plan: RiverPlan, close = false) {
  const n = view.steps.length;
  const dense = close || isDense(n);
  const { endsHead } = view;
  const head = Math.max(longestWord(endsHead?.name ?? ""), textWide(endsHead?.figure, TYPE.count));
  const lanes = {
    doors: laneOf(view.doors, close, DOOR),
    ends: laneOf(view.ends, close, END, head),
  };
  // Over the doors may stand what their shares lead to; over the ends there is 10px of room.
  const doorsLead = view.through !== null && plan.ways[0] === 0 ? DOORS_GAP : 0;
  const over = view.through === null ? 10 : 0;
  const doors = rowsOf(view.doors, plan.ways, {
    gap: DOORS_GAP,
    most: over,
    lead: doorsLead,
    room: lanes.doors.room,
    close,
  });
  const ends = rowsOf(view.ends, plan.parts, {
    gap: ENDS_GAP,
    most: 10,
    room: lanes.ends.room,
    close,
  });
  const bend = bendWide(
    doors.map(({ band }) => band),
    plan.mouth?.slices ?? [],
  );
  const joins = close ? Math.round(Math.min(JOINS[1], Math.max(JOINS[0], bend * 0.7))) : bend;
  // Over the arms there is room for the last step's words, unless the ends have a head there.
  const lastSpan = ends.length > 0 && !endsHead ? 3 : 1;
  const first = doors.length > 0 ? (close ? 3 : 4) : 1;
  return {
    close,
    dense,
    lanes,
    doors,
    doorsLead,
    ends,
    /** How wide the doors' streams have to come together, and the last step's to come apart. */
    joins,
    arms: close ? ARMS : dense ? 56 : 72,
    lastSpan,
    /** The first column of the steps, and of what the last one falls into. */
    first,
    after: first + n,
  };
}
export type Layout = ReturnType<typeof layoutOf>;

/** What the streams that leave in a column need for their words, side by side or under another. */
export const fallsWide = (plan: RiverPlan, column: number, close = false) =>
  close
    ? Math.max(0, ...fallsAt(plan, column).map(({ fall, room }) => fall.at[1] + room + NEXT))
    : fallsAt(plan, column).reduce((sum, { room }) => sum + room + BESIDE, INNER);
/** What stays free there behind the words, before the next step's line. */
export const NEXT = 8;

/** What stands beside a share: its arrow, what the key has around it, and what it changed by. */
const besideShare = ({ change }: WayView, canChoose: boolean) =>
  (canChoose ? 38 : 22) + (drawn(change) ? textWide(change) + 6 : 0);

/** The longest word of a step's notes. */
const notesWide = ({ notes }: StepView) => Math.max(0, ...notes.map(noteWide));
/**
 * The longest of a step's words, which its column is never narrower than. Only the closer form counts
 * them all: the other one goes by the name alone, so that it turns where it always did.
 */
const wordsWide = (step: StepView, close: boolean) =>
  Math.max(
    longestWord(step.of.name),
    ...(close ? [notesWide(step), textWide(step.change), longestOf(step.detail)] : []),
  );

/** How wide each column of a stretch nobody has counted has to be, for what stands over all of it. */
export function stretchWide(
  view: RiverView,
  plan: RiverPlan,
  { from, many }: SilentView,
  canChoose: boolean,
  close = false,
): number {
  const way = wayAt(view, from);
  const steps = view.steps.slice(from, from + many);
  const over = Math.max(
    fallsWide(plan, from, close),
    way ? textWide(`${way.share} ${way.words}`) + PAD + besideShare(way, canChoose) : 0,
  );
  /** The words in the place of the counts, each over its own columns, with a dash on either side. */
  const words = view.silent.flatMap((group) => {
    if (group.from < from || group.from >= from + many) return [];
    const { figure, change, detail } = view.steps[group.from]!;
    const more = [change, detail].map((text) => (drawn(text) ? textWide(text) + 8 : 0));
    return (textWide(figure, TYPE.loss) + 48 + more[0]! + more[1]!) / group.many;
  });
  const names = steps.map(
    (step) => Math.max(longestWord(step.of.name), close ? notesWide(step) : 0) + PAD,
  );
  return Math.ceil(Math.max(over / many, ...words, ...names));
}

/**
 * About how wide the figure is at its narrowest, in px: under that the river runs down. Reckoned from
 * the letters of its words, as everything here is.
 */
export function needOf(
  view: RiverView,
  plan: RiverPlan,
  { close, dense, lanes: slim, joins, arms }: Layout,
  canChoose: boolean,
): number {
  const most = (all: readonly number[]) => Math.max(0, ...all);
  /** The words at one end of the river: the widest name, and the widest count after it. */
  const lanes = (all: readonly LaneView[]) =>
    most(all.map((lane) => Math.min(LANE, nameWide(lane)))) + most(all.map(countWide));
  const steps = view.steps.map((step, at) => {
    const stretch = stretchAt(view, at);
    if (stretch) return stretchWide(view, plan, stretch, canChoose, close);
    const way = wayAt(view, at);
    // It stands 4px clear of the count. Of what it is a share stands beside it where that is apart.
    const said = way && (way.isApart ? `${way.share} ${way.words}` : way.share);
    const share = way ? textWide(said) + (close ? 0 : 4) + besideShare(way, canChoose) : 0;
    const count = textWide(step.written ?? step.figure, TYPE.count);
    return most([
      76,
      wordsWide(step, close) + PAD,
      (dense ? Math.max(count, share) : count + share) + PAD,
      fallsWide(plan, at, close),
    ]);
  });
  if (close) {
    return (
      (view.doors.length > 0 ? slim.doors.wide + joins : 0) +
      steps.reduce((sum, wide) => sum + wide, 0) +
      (view.ends.length > 0 ? arms + slim.ends.wide : 0)
    );
  }
  const figures = most(view.ends.map(({ figure }) => textWide(figure)));
  const parts = lanes(view.ends) + 10 + GAP + (figures && figures + GAP);
  const head = most([textWide(view.endsHead?.name), textWide(view.endsHead?.figure, TYPE.count)]);
  return (
    (view.doors.length > 0 ? lanes(view.doors) + PAD + joins : 0) +
    steps.reduce((sum, wide) => sum + wide, 0) +
    (view.ends.length > 0 ? arms + Math.max(parts, head) : 0)
  );
}
