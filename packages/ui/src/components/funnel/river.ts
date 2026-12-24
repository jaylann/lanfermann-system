import { amountOf } from "./flow";
import { bentAt, HOLD } from "./river-shape";

/**
 * How a `FunnelRiver` runs, apart from its markup: which step stands on which line, how wide each
 * stream is there, and how a section of it goes on into the next. Everything is in shares of the
 * river's width, from 0 to 1. Plain functions, so the rules are tested on numbers; the outlines
 * they lead to are in `river-shape.ts`.
 */

/** A stream at a line: where it begins and ends across the river, from 0 to 1. */
export type Band = readonly [number, number];

/** One step as the river reads it. */
export type RiverStep = {
  key: string;
  /** What it counts; `null` where nobody knows, `false` where it counts nobody. */
  value: RiverValue;
  /** Its width apart from its count, as a share of what is usual. */
  width?: number | undefined;
  /** How deep its water is, where that is not worked out from its place. */
  deep?: number | undefined;
};

export type RiverValue = number | null | false;

/** One flow as the river reads it: a door, or what the doors join. */
export type RiverFlow = {
  steps: readonly RiverStep[];
  /** Whether it leads into the joined flow (a door only). */
  joins?: boolean;
};

/**
 * What a step's width says: how many reached it (`count`), a share of what is usual (`share`), or
 * nothing, since nobody knows (`unknown`) or it counts nobody (`dry`). The last two have no water.
 */
export type RiverCourse = "count" | "share" | "unknown" | "dry";

export function courseOf({ value, width }: Pick<RiverStep, "value" | "width">): RiverCourse {
  // What has no usual to be a share of (a usual of 0) has none.
  if (Number.isFinite(width)) return "share";
  if (value === null) return "unknown";
  return value === false ? "dry" : "count";
}

/** Which flow a stretch belongs to: a door by its place, or what they join. */
export type RiverStream = number | "joined";

/** One section of a stream between two lines. */
export type RiverStretch = {
  stream: RiverStream;
  /** The step it belongs to. One step may run past several lines. */
  step: number;
  from: Band;
  to: Band;
  /** Whether the stream begins here. */
  starts: boolean;
  /** How it goes on: into the next section with a tongue, on as the same one, or not at all. */
  foot: "tongue" | "on" | "end";
  /** Whether its step is too large for the scale; the stretch is then as wide as there is room. */
  open: boolean;
  /** How far before the next line it ends, in px, where something else stands there. */
  short: number;
  /** How deep the water is, from 0 to 1: it deepens towards the last step. */
  deep: number;
  /** The section its tongue lies on. */
  below: { stream: RiverStream; step: number; deep: number } | null;
};

/**
 * The bed of a step whose width is not its count, between two lines: as wide as the river is there
 * where nothing is missing. Water that is a share of the usual fills that share of it.
 */
export type RiverBed = {
  stream: RiverStream;
  step: number;
  /** A dry step has a place, for what stands beside it, and nothing is drawn there. */
  is: Exclude<RiverCourse, "count">;
  band: Band;
  /** Whether it begins on this line, and whether it ends before the next: like beds are one. */
  opens: boolean;
  ends: boolean;
  /** How far down its row it reaches, from 0 to 1. */
  until: number;
  /** How far before the next line it ends, in px, as a stream that ends does. */
  short: number;
};

/** One line across the river and what flows from it to the next. */
export type RiverLine = {
  /** The step of each door that stands on this line, in the order of the doors. */
  doors: readonly (number | null)[];
  /** The joined flow's step that stands here. */
  joined: number | null;
  stretches: readonly RiverStretch[];
  beds: readonly RiverBed[];
};

/** The room between two streams. */
const GAP = 0.05;
/** The least a step that counts anything is wide, so it never vanishes. */
const THREAD = 0.018;
/** How deep the water is where a flow begins, where a door ends, and where the doors have joined. */
const DEEP = { first: 0.16, door: 0.42, joined: 0.6 } as const;
/** How far down its row a bed reaches at most where another door's stream is about to run over it. */
const CROSSED = 0.5;
/** How far before the next line a stream ends that leads elsewhere (px): there, and before a name. */
const SHORT = { beside: 12, below: 44 } as const;

/**
 * How many of a flow's first steps are out of proportion to what follows: impressions before
 * clicks. A step is, where it is more than five times everything after it and two steps or more
 * are left: with one left, that share is what the figure is about. The river takes them off its
 * scale only where that is needed (`riverLines`).
 */
export function openSteps(values: readonly number[]): number {
  let open = 0;
  while (values.length - open > 2) {
    const after = Math.max(...values.slice(open + 1));
    if (after <= 0 || values[open]! <= 5 * after) break;
    open += 1;
  }
  return open;
}

/**
 * The line each step stands on, by name: equal steps of two doors share one. A step that comes
 * earlier in the first door than one they share already has a line of its own, or the second door
 * would run upwards.
 */
function nameLines(doors: readonly (readonly string[])[]): string[][] {
  const [first = []] = doors;
  return doors.map((steps, side) => {
    if (side === 0) return [...steps];
    let shared = -1;
    return steps.map((step) => {
      const same = first.indexOf(step);
      if (same < 0) return step;
      if (same < shared) return `${side} ${step}`;
      shared = same;
      return step;
    });
  });
}

/** The order of the lines the doors' steps stand on; `keys[door][step]` names a step's line. */
function mergeLines(keys: readonly (readonly string[])[]): string[] {
  const lines: string[] = [];
  for (const door of keys) {
    door.forEach((key, index) => {
      if (lines.includes(key)) return;
      // A step of its own stands right before the first one after it that has a line already.
      const next = door.slice(index + 1).find((each) => lines.includes(each));
      lines.splice(next === undefined ? lines.length : lines.indexOf(next), 0, key);
    });
  }
  return lines;
}

/** What a step counts on the scale: nothing where its width is no count. */
export const countOf = (step: Pick<RiverStep, "value" | "width">) =>
  courseOf(step) === "count" && typeof step.value === "number" ? amountOf(step.value) : 0;

/** The depth a step says itself, if that is a number. */
export const deepOf = ({ deep }: Pick<RiverStep, "deep">) =>
  deep === undefined || Number.isNaN(deep) ? undefined : Math.min(1, Math.max(0, deep));

export const isWater = (course: RiverCourse | undefined) =>
  course === "count" || course === "share";

/** The first steps of a flow that are out of proportion, by those whose width is a count. */
function openOf(steps: readonly RiverStep[]): ReadonlySet<number> {
  const counted = steps.flatMap((step, index) => (courseOf(step) === "count" ? [index] : []));
  return new Set(counted.slice(0, openSteps(counted.map((index) => countOf(steps[index]!)))));
}

/** How wide a share of the usual runs in a bed so wide: never thinner than a thread, never over it. */
const shareOf = (share: number, bed: number) =>
  share > 0 ? Math.min(bed, Math.max(THREAD, share * bed)) : 0;

/**
 * The river of `doors` that join into `joined`, line by line from the top.
 *
 * `beside` puts equal steps of two doors (by their keys) on one line, and their steps off the scale
 * on the top ones, each door along its own bank. Without it the doors stand one after the other,
 * each in a lane of its own whose bank towards the figures (the end) is straight.
 *
 * One linear scale for all of it: the widest line fills the river. The first steps of a flow that
 * are out of proportion (`openSteps`) are taken off it where the least step would otherwise be a
 * thread and the rest gains at least twice its width. A step may be larger than the one before it
 * (the steps are counts of the same days, not the same people), and the river then widens. Between
 * two of its steps' lines a stream already runs as wide as the one it leads to.
 *
 * A step whose width is no count (`courseOf`) is off that scale. It has a bed instead, as wide on
 * each of its lines: the whole river in a single flow, an even part of it in a door, which the
 * counted streams beside it leave free. A share of the usual fills that share of its bed. Where
 * nobody knows the count, or there is none, no water runs: the stream ends above that step and
 * another one begins below it, each on its own line.
 *
 * `oneScale` takes no step off the scale, however large it is.
 */
export function riverLines(
  doors: readonly RiverFlow[],
  joined: RiverFlow,
  beside: boolean,
  oneScale = false,
): RiverLine[] {
  const counts = doors.map((door) => door.steps.map(countOf));
  const joinedCounts = joined.steps.map(countOf);
  const courses = doors.map((door) => door.steps.map(courseOf));
  const joinedCourses = joined.steps.map(courseOf);
  const joins = doors.map(
    (door) => door.joins !== false && door.steps.length > 0 && joined.steps.length > 0,
  );
  const anyJoins = joins.includes(true);
  const none: ReadonlySet<number> = new Set();
  let open = doors.map((door) => (oneScale ? none : openOf(door.steps)));
  let joinedOpen = oneScale || anyJoins ? none : openOf(joined.steps);

  // --- which step stands on which line ------------------------------------------------------------

  /**
   * Whether a step stands on the top lines: off the scale, or beside such a one of the other door,
   * unless that door has the same step further down.
   */
  const onTop = (side: number, index: number) => {
    if (open[side]!.has(index)) return true;
    const scaledFrom = courses[side]!.findIndex(
      (course, step) => course === "count" && !open[side]!.has(step),
    );
    return (
      (scaledFrom < 0 || index < scaledFrom) &&
      open.some(
        (steps, other) =>
          other !== side &&
          steps.has(index) &&
          !doors[other]!.steps.some(
            ({ key }, step) => key === doors[side]!.steps[index]!.key && !steps.has(step),
          ),
      )
    );
  };
  const keys = nameLines(
    doors.map((door, side) =>
      door.steps.map((step, index) =>
        !beside ? `${side} ${index}` : onTop(side, index) ? `open ${index}` : `key ${step.key}`,
      ),
    ),
  );
  const lines = mergeLines(keys);
  /**
   * The step a door is at on a line, and whether that is the step's own line. Between two of its
   * lines a door runs on as the next step; where one of the two has no water nothing runs, and the
   * next step waits for its line.
   */
  type Here = { step: number; stands: boolean; waits: boolean } | null;
  const at: Here[][] = lines.map((line, row) =>
    doors.map((door, side): Here => {
      const step = keys[side]!.indexOf(line);
      if (step >= 0) return { step, stands: true, waits: false };
      const before = keys[side]!.findLastIndex((key) => lines.indexOf(key) < row);
      if (before < 0) return null;
      const next = before + 1 < door.steps.length ? before + 1 : before;
      if (next === before && !joins[side]) return null;
      const waits = [before, next].some((each) => !isWater(courses[side]![each]));
      return { step: next, stands: false, waits };
    }),
  );
  const courseAt = (row: number, side: number) => {
    const here = at[row]?.[side];
    return here && !here.waits ? courses[side]![here.step] : undefined;
  };

  // --- the scale ----------------------------------------------------------------------------------

  /** What a door counts on a line, on the scale: nothing where it is not there or off the scale. */
  const scaled = (row: number, side: number) => {
    const here = at[row]![side];
    return here && !here.waits && !open[side]!.has(here.step) ? counts[side]![here.step]! : 0;
  };
  const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);
  const parts = counts.map((values, side) => (joins[side] ? (values.at(-1) ?? 0) : 0));
  const widestOf = () =>
    doors.map((_, side) => Math.max(0, ...lines.map((__, row) => scaled(row, side))));
  /** The room the doors share, the bed of one of them, and which of them need one. */
  const shared = 1 - GAP * Math.max(0, doors.length - 1);
  const bed = shared / Math.max(1, doors.length);
  const needsBed = (course: RiverCourse | undefined) => course === "share" || course === "unknown";
  const bedded = courses.map((steps) => steps.some(needsBed));
  const hasBedOn = (row: number, side: number) => needsBed(courseAt(row, side));
  const bedsOn = (row: number) => bed * doors.filter((_, side) => hasBedOn(row, side)).length;
  const isOpenAt = (row: number, side: number) => {
    const here = at[row]?.[side];
    return here ? open[side]!.has(here.step) : false;
  };
  /**
   * The lines whose room a door has at the foot of one: a stream comes to the next one's on the way
   * there; what ends there, water or a bed, still has its own.
   */
  const feetOf = (row: number, side: number) => {
    const course = courseAt(row, side);
    if (!course || course === "dry") return [];
    const goesOn = isWater(course) && isWater(courseAt(row + 1, side));
    return goesOn ? (course === "share" ? [row, row + 1] : [row + 1]) : [row];
  };
  // Where one of two doors is still on a line and the other on the next one already. Where all is
  // counted that takes a door that does not join and ends early: such a river stays as it was.
  const isPlain = [...courses.flat(), ...joinedCourses].every((course) => course === "count");
  const feet =
    !beside || isPlain
      ? []
      : lines.slice(1).flatMap((_, row) => {
          const [left = [], right = []] = [feetOf(row, 0), feetOf(row, 1)];
          return left.flatMap((one) => right.filter((two) => two !== one).map((two) => [one, two]));
        });
  /** The count that fills the river, where `amount` has only so much of the doors' room. */
  const filling = (amount: number, room: number) => (amount > 0 ? amount * (shared / room) : 0);
  /** The count that fills the river. */
  const fullOf = () => {
    const widest = beside ? [] : widestOf();
    return Math.max(
      0,
      ...joinedCounts.filter((_, step) => !joinedOpen.has(step)),
      sum(parts),
      ...(beside
        ? [
            ...lines.map((_, row) =>
              filling(sum(doors.map((__, side) => scaled(row, side))), shared - bedsOn(row)),
            ),
            // One off the scale has as much room there as a bed.
            ...feet.map((rows) =>
              filling(
                sum(rows.map(scaled)),
                shared -
                  bed *
                    rows.filter((row, side) => hasBedOn(row, side) || isOpenAt(row, side)).length,
              ),
            ),
          ]
        : [
            filling(
              sum(widest.filter((_, side) => !bedded[side])),
              shared - bed * bedded.filter(Boolean).length,
            ),
            ...widest.filter((_, side) => bedded[side]).map((amount) => filling(amount, bed)),
          ]),
    );
  };
  let full = fullOf();
  if (joinedOpen.size > 0 || open.some((steps) => steps.size > 0)) {
    const apart = { open, joinedOpen, full };
    open = counts.map(() => none);
    joinedOpen = none;
    full = fullOf();
    const least = Math.min(...[...counts.flat(), ...joinedCounts].filter((count) => count > 0));
    if (least / full < THREAD && apart.full <= full / 2) ({ open, joinedOpen, full } = apart);
  }
  const widest = widestOf();
  // In lanes, a door that counts next to nothing is a thread all the same: it takes that from the
  // others that count, or the first lane would begin before the river does.
  const counted = shared - bed * bedded.filter(Boolean).length;
  const roomBeside = (threads: number) =>
    threads > 0 ? shared - THREAD * threads * (shared / counted) : shared;
  const threadsIn = (room: number) =>
    beside
      ? 0
      : widest.filter((most, side) => !bedded[side] && most > 0 && (most / full) * room < THREAD)
          .length;
  let threads = threadsIn(1);
  let room = roomBeside(threads);
  // The less there is, the more of them may be threads.
  while (!isPlain && threadsIn(room) > threads) {
    threads = threadsIn(room);
    room = roomBeside(threads);
  }
  const width = (value: number) =>
    value > 0 && full > 0 ? Math.max(THREAD, (value / full) * room) : 0;

  // --- where each stream runs ---------------------------------------------------------------------

  /** Where a lane ends: before the lanes of the doors after it. */
  const laneWidths = doors.map((_, side) => (bedded[side] ? bed : width(widest[side]!)));
  const lanes = doors.map((_, side) => 1 - sum(laneWidths.slice(side + 1).map((own) => own + GAP)));
  /** So wide along a door's own bank. */
  const along = (side: number, own: number): Band =>
    !beside ? [lanes[side]! - own, lanes[side]!] : side === 0 ? [0, own] : [1 - own, 1];
  /** Where a door's steps have their bed, those whose width is no count. */
  const bedBands = doors.map((_, side) => along(side, beside ? bed : laneWidths[side]!));
  const bandsOn = (row: number): (Band | null)[] => {
    const here = at[row]!;
    const isOpen = (side: number) => here[side]! !== null && open[side]!.has(here[side]!.step);
    const present = doors.map((_, side) => side).filter((side) => here[side] && !here[side].waits);
    const taken = sum(present.filter((side) => !isOpen(side)).map((s) => width(scaled(row, s))));
    const free =
      (1 - taken - bedsOn(row) - GAP * (present.length - 1)) /
      Math.max(1, present.filter(isOpen).length);
    return doors.map((door, side): Band | null => {
      const course = courseAt(row, side);
      if (!isWater(course)) return null;
      if (course === "share") {
        return along(side, shareOf(door.steps[here[side]!.step]!.width ?? 0, bed));
      }
      if (!isOpen(side)) return along(side, width(scaled(row, side)));
      if (beside) return along(side, free);
      // Off the scale, it takes what the lanes before it leave.
      const before = here.slice(0, side).some(Boolean) ? lanes[side - 1]! + GAP : 0;
      const end = lanes[side]!;
      return [Math.min(before, end), end];
    });
  };
  const bands = lines.map((_, row) => bandsOn(row));
  // A step off the scale has what is left on its line, and leaves the other door its room at a foot.
  const widthAt = (row: number, side: number) => {
    const [start, end] = hasBedOn(row, side) ? along(side, bed) : bands[row]![side]!;
    return end - start;
  };
  for (const rows of feet) {
    const early = rows[0]! < rows[1]! ? 0 : 1;
    const late = 1 - early;
    const side = isOpenAt(rows[late]!, late) ? late : early;
    const row = rows[side]!;
    if (!isOpenAt(row, side)) continue;
    const rest = 1 - GAP - widthAt(rows[1 - side]!, 1 - side);
    bands[row]![side] = along(side, Math.min(widthAt(row, side), rest));
  }
  const joinedBand = (step: number): Band => {
    if (joinedOpen.has(step)) return [0, 1];
    const own =
      joinedCourses[step] === "share"
        ? shareOf(joined.steps[step]!.width ?? 0, 1)
        : width(joinedCounts[step]!);
    return beside ? [0.5 - own / 2, 0.5 + own / 2] : [1 - own, 1];
  };

  // --- where the doors join -----------------------------------------------------------------------

  /**
   * Where each door arrives at the joined flow's first line. Together they fill it, also where it
   * counts more than they do: the river widens there, as it does to any larger count, and the words
   * beside it say what came through no door. A door whose last step has no water brings none. Where
   * the width of one that does is no count, they share the mouth as wide as they run.
   */
  const arrivals: Band[] = [];
  const lastBand = (side: number) => (joins[side] ? bands.at(-1)?.[side] : null) ?? null;
  const isCounted = doors.every((_, side) => !lastBand(side) || courses[side]!.at(-1) === "count");
  const weights = isCounted
    ? parts
    : doors.map((_, side) => {
        const [start, end] = lastBand(side) ?? [0, 0];
        return end - start;
      });
  const arriving = isWater(joinedCourses[0]) ? sum(weights) : 0;
  if (anyJoins) {
    const [start, end] = joinedBand(0);
    let reached = start;
    for (const weight of weights) {
      const next = arriving > 0 ? reached + ((end - start) * weight) / arriving : reached;
      arrivals.push([reached, next]);
      reached = next;
    }
  }

  // --- the sections -------------------------------------------------------------------------------

  const between = (first: number, end: number, share: number) => first + (end - first) * share;
  const doorDeep = (side: number, step: number) => {
    const { steps } = doors[side]!;
    const last = steps.length - 1;
    return (
      deepOf(steps[step]!) ?? (last > 0 ? between(DEEP.first, DEEP.door, step / last) : DEEP.door)
    );
  };
  // A share of the usual is often all of it. The deepest tone over the whole river would be the
  // loudest thing on the page, and say nothing: there the water keeps to the light half.
  const calm = joinedCourses.includes("share");
  const joinedDeep = (step: number) => {
    const first = !anyJoins ? DEEP.first : calm ? DEEP.door : DEEP.joined;
    const deepest = !calm ? 1 : anyJoins ? DEEP.joined : DEEP.door;
    const last = joinedCounts.length - 1;
    return (
      deepOf(joined.steps[step]!) ?? (last > 0 ? between(first, deepest, step / last) : deepest)
    );
  };
  const empty = ([start, end]: Band) => end - start <= 0;
  const ended = beside ? SHORT.beside : SHORT.below;
  const flows = (stretch: RiverStretch) => !empty(stretch.from) || !empty(stretch.to);
  /** How far down the last line a door's bed is free, before another's stream bends over it. */
  const freeTo = (side: number, [start, end]: Band) =>
    Math.min(
      1,
      ...doors.map((_, other) => {
        const water = other === side ? null : lastBand(other);
        if (!water || empty(water) || arriving <= 0) return 1;
        const mouth = arrivals[other]!;
        const [from, to, edge] =
          other < side ? [water[1], mouth[1], start] : [-water[0], -mouth[0], -end];
        // It ends before that one has crossed half of the room between the two.
        return to <= edge ? 1 : Math.min(CROSSED, bentAt((edge - GAP / 2 - from) / (to - from)));
      }),
    );

  const bedOf = (stream: RiverStream, step: number, is: RiverBed["is"], band: Band): RiverBed => ({
    stream,
    step,
    is,
    band,
    opens: true,
    ends: true,
    until: 1,
    short: 0,
  });

  const result: RiverLine[] = lines.map((_, row) => {
    const isLast = row === lines.length - 1;
    const stretches: RiverStretch[] = [];
    const beds: RiverBed[] = [];
    doors.forEach((__, side) => {
      const here = at[row]![side];
      const from = bands[row]![side]!;
      if (!here || here.waits) return;
      const then = isLast ? null : at[row + 1]![side];
      const goesOn = then?.step === here.step;
      const course = courses[side]![here.step]!;
      const leads = isLast && joins[side]!;
      const arrives = leads && isWater(joinedCourses[0]);
      if (course !== "count") {
        // Where the doors join there is no bed: each stream leaves its own for the mouth.
        const bends = arrives && from !== null && !empty(from);
        const until = bends ? HOLD : isLast ? freeTo(side, bedBands[side]!) : 1;
        const short = then || until < 1 || (isLast && joined.steps.length === 0) ? 0 : ended;
        beds.push({ ...bedOf(side, here.step, course, bedBands[side]!), until, short });
      }
      if (!from) return;
      const after = then ? bands[row + 1]![side]! : null;
      const to = after ?? (arrives ? arrivals[side]! : from);
      stretches.push({
        stream: side,
        step: here.step,
        from,
        to,
        starts: here.stands && !empty(from) && !isWater(courses[side]![here.step - 1]),
        foot: goesOn || empty(to) ? "on" : after || arrives ? "tongue" : "end",
        // One that would join, but for the step it joins, ends at that step's line.
        short: then || leads || (isLast && joined.steps.length === 0) ? 0 : ended,
        open: open[side]!.has(here.step),
        deep: doorDeep(side, here.step),
        below: arrives
          ? { stream: "joined", step: 0, deep: joinedDeep(0) }
          : then && after && !goesOn
            ? { stream: side, step: then.step, deep: doorDeep(side, then.step) }
            : null,
      });
    });
    return {
      doors: at[row]!.map((here) => (here?.stands ? here.step : null)),
      joined: null,
      stretches: stretches.filter(flows),
      beds,
    };
  });

  joined.steps.forEach((_, step) => {
    const course = joinedCourses[step]!;
    const isLast = step === joined.steps.length - 1;
    const goesOn = !isLast && isWater(joinedCourses[step + 1]);
    const from = joinedBand(step);
    const to = goesOn ? joinedBand(step + 1) : from;
    const stretch: RiverStretch = {
      stream: "joined",
      step,
      from,
      to,
      starts: !empty(from) && (step === 0 ? arriving === 0 : !isWater(joinedCourses[step - 1])),
      foot: !goesOn ? "end" : empty(to) ? "on" : "tongue",
      short: 0,
      open: joinedOpen.has(step),
      deep: joinedDeep(step),
      below: goesOn ? { stream: "joined", step: step + 1, deep: joinedDeep(step + 1) } : null,
    };
    result.push({
      doors: doors.map(() => null),
      joined: step,
      stretches: isWater(course) ? [stretch].filter(flows) : [],
      beds: course === "count" ? [] : [bedOf("joined", step, course, [0, 1])],
    });
  });
  // Like beds of one stream are one bed, whatever steps they are of.
  const isSame = (bed: RiverBed, line: RiverLine | undefined) =>
    line?.beds.some((each) => each.stream === bed.stream && each.is === bed.is) ?? false;
  return result.map((line, row) => ({
    ...line,
    beds: line.beds.map((each) => ({
      ...each,
      opens: !isSame(each, result[row - 1]),
      ends: !isSame(each, result[row + 1]),
    })),
  }));
}

/**
 * What the joined step counts beyond its doors, however little it is; 0 where it does not, or
 * where one of the counts is not known, as nobody can say it then.
 */
export function unnamedPart(doors: readonly RiverFlow[], joined: RiverFlow): number {
  const parts = doors
    .filter((door) => door.joins !== false && door.steps.length > 0)
    .map((door) => door.steps.at(-1)!.value);
  const whole = joined.steps[0]?.value ?? 0;
  const isCount = (value: RiverValue) => typeof value === "number";
  if (parts.length === 0 || !isCount(whole) || !parts.every(isCount)) return 0;
  return Math.max(0, amountOf(whole) - parts.reduce((all, part) => all + amountOf(part), 0));
}
