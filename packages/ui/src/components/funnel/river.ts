import { amountOf } from "./flow";

/**
 * How a `FunnelRiver` runs, apart from its markup: which step stands on which line, how wide each
 * stream is there, and how a section of it goes on into the next. Everything is in shares of the
 * river's width, from 0 to 1. Plain functions, so the rules are tested on numbers; the outlines
 * they lead to are in `river-shape.ts`.
 */

/** A stream at a line: where it begins and ends across the river, from 0 to 1. */
export type Band = readonly [number, number];

/** One flow as the river reads it: a door, or what the doors join. */
export type RiverFlow = {
  steps: readonly { key: string; value: number }[];
  /** Whether it leads into the joined flow (a door only). */
  joins?: boolean;
};

/** Which flow a stretch belongs to: a door by its place, what they join, or what no door names. */
export type RiverStream = number | "joined" | "rest";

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

/** One line across the river and what flows from it to the next. */
export type RiverLine = {
  /** The step of each door that stands on this line, in the order of the doors. */
  doors: readonly (number | null)[];
  /** The joined flow's step that stands here. */
  joined: number | null;
  stretches: readonly RiverStretch[];
};

/** The room between two streams. */
const GAP = 0.05;
/** The least a step that counts anything is wide, so it never vanishes. */
const THREAD = 0.018;
/** How deep the water is where a flow begins, where a door ends, and where the doors have joined. */
const DEEP = { first: 0.16, door: 0.42, joined: 0.6 } as const;
/** How far before the next line a stream ends that leads elsewhere (px): there, and before a name. */
const SHORT = { beside: 12, below: 44 } as const;
/** From which share of the joined step a part that no door names has a stream of its own. */
const REST = 0.03;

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
 */
export function riverLines(
  doors: readonly RiverFlow[],
  joined: RiverFlow,
  beside: boolean,
): RiverLine[] {
  const counts = doors.map((door) => door.steps.map((step) => amountOf(step.value)));
  const joinedCounts = joined.steps.map((step) => amountOf(step.value));
  const joins = doors.map(
    (door) => door.joins !== false && door.steps.length > 0 && joined.steps.length > 0,
  );
  const anyJoins = joins.includes(true);
  let open = counts.map(openSteps);
  let joinedOpen = anyJoins ? 0 : openSteps(joinedCounts);

  // --- which step stands on which line ------------------------------------------------------------

  const keys = nameLines(
    doors.map((door, side) =>
      door.steps.map((step, index) =>
        !beside ? `${side} ${index}` : index < open[side]! ? `open ${index}` : `key ${step.key}`,
      ),
    ),
  );
  const lines = mergeLines(keys);
  type Here = { step: number; stands: boolean } | null;
  const at: Here[][] = lines.map((line, row) =>
    doors.map((door, side): Here => {
      const step = keys[side]!.indexOf(line);
      if (step >= 0) return { step, stands: true };
      const before = keys[side]!.findLastIndex((key) => lines.indexOf(key) < row);
      if (before < 0) return null;
      if (before + 1 < door.steps.length) return { step: before + 1, stands: false };
      return joins[side] ? { step: before, stands: false } : null;
    }),
  );

  // --- the scale ----------------------------------------------------------------------------------

  /** What a door counts on a line, on the scale: nothing where it is not there or off the scale. */
  const scaled = (row: number, side: number) => {
    const here = at[row]![side];
    return here && here.step >= open[side]! ? counts[side]![here.step]! : 0;
  };
  const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);
  const parts = counts.map((values, side) => (joins[side] ? (values.at(-1) ?? 0) : 0));
  const widestOf = () =>
    doors.map((_, side) => Math.max(0, ...lines.map((__, row) => scaled(row, side))));
  /** The count that fills the river. */
  const fullOf = () =>
    Math.max(
      0,
      ...joinedCounts.slice(joinedOpen),
      sum(parts),
      ...(beside
        ? lines.map((_, row) => sum(doors.map((__, side) => scaled(row, side))))
        : [sum(widestOf())]),
    );
  let full = fullOf();
  if (joinedOpen > 0 || open.some((steps) => steps > 0)) {
    const apart = { open, joinedOpen, full };
    open = counts.map(() => 0);
    joinedOpen = 0;
    full = fullOf();
    const least = Math.min(...[...counts.flat(), ...joinedCounts].filter((count) => count > 0));
    if (least / full < THREAD && apart.full <= full / 2) ({ open, joinedOpen, full } = apart);
  }
  const widest = widestOf();
  // In lanes, a door that counts next to nothing is a thread all the same: it takes that from the
  // others, or the first lane would begin before the river does.
  const threads = beside ? 0 : widest.filter((most) => most > 0 && most / full < THREAD).length;
  const room = 1 - GAP * Math.max(0, doors.length - 1) - THREAD * threads;
  const width = (value: number) =>
    value > 0 && full > 0 ? Math.max(THREAD, (value / full) * room) : 0;

  // --- where each stream runs ---------------------------------------------------------------------

  /** Where a lane ends: before the lanes of the doors after it. */
  const lanes = doors.map(
    (_, side) => 1 - sum(widest.slice(side + 1).map((value) => width(value) + GAP)),
  );
  const bandsOn = (row: number): (Band | null)[] => {
    const here = at[row]!;
    const isOpen = (side: number) => here[side]! !== null && here[side]!.step < open[side]!;
    if (!beside) {
      return doors.map((_, side) => {
        if (!here[side]) return null;
        const end = lanes[side]!;
        if (!isOpen(side)) return [end - width(scaled(row, side)), end];
        // Off the scale, it takes what the lanes before it leave.
        const before = here.slice(0, side).some(Boolean) ? lanes[side - 1]! + GAP : 0;
        return [Math.min(before, end), end];
      });
    }
    const present = doors.map((_, side) => side).filter((side) => here[side]);
    const taken = sum(present.filter((side) => !isOpen(side)).map((s) => width(scaled(row, s))));
    const free =
      (1 - taken - GAP * (present.length - 1)) / Math.max(1, present.filter(isOpen).length);
    return doors.map((_, side) => {
      if (!here[side]) return null;
      const own = isOpen(side) ? free : width(scaled(row, side));
      return side === 0 ? [0, own] : [1 - own, 1];
    });
  };
  const bands = lines.map((_, row) => bandsOn(row));
  const joinedBand = (step: number): Band => {
    if (step < joinedOpen) return [0, 1];
    const own = width(joinedCounts[step]!);
    return beside ? [0.5 - own / 2, 0.5 + own / 2] : [1 - own, 1];
  };

  // --- where the doors join -----------------------------------------------------------------------

  const whole = joinedCounts[0] ?? 0;
  const unnamed = anyJoins && whole > 0 ? (whole - sum(parts)) / whole : 0;
  const rest = unnamed >= REST ? whole - sum(parts) : 0;
  /** What arrives at the joined flow's first line, from side to side. */
  const arriving: { stream: RiverStream; value: number }[] = anyJoins
    ? doors.map((_, side) => ({ stream: side, value: parts[side]! }))
    : [];
  // What no door names wells up between two doors, or before the first of several.
  if (rest > 0) arriving.splice(beside ? 1 : 0, 0, { stream: "rest", value: rest });
  const arrivals = new Map<RiverStream, Band>();
  if (anyJoins) {
    const [start, end] = joinedBand(0);
    const all = sum(arriving.map((each) => each.value));
    let reached = start;
    for (const { stream, value } of arriving) {
      const next = all > 0 ? reached + ((end - start) * value) / all : reached;
      arrivals.set(stream, [reached, next]);
      reached = next;
    }
  }

  // --- the sections -------------------------------------------------------------------------------

  const doorDeep = (side: number, step: number) => {
    const last = doors[side]!.steps.length - 1;
    return last > 0 ? DEEP.first + (DEEP.door - DEEP.first) * (step / last) : DEEP.door;
  };
  const joinedDeep = (step: number) => {
    const first = anyJoins ? DEEP.joined : DEEP.first;
    const last = joinedCounts.length - 1;
    return last > 0 ? first + (1 - first) * (step / last) : 1;
  };
  const empty = ([start, end]: Band) => end - start <= 0;
  const ended = beside ? SHORT.beside : SHORT.below;
  const flows = (stretch: RiverStretch) => !empty(stretch.from) || !empty(stretch.to);

  const result: RiverLine[] = lines.map((_, row) => {
    const isLast = row === lines.length - 1;
    const stretches: RiverStretch[] = [];
    doors.forEach((__, side) => {
      const here = at[row]![side];
      const from = bands[row]![side];
      if (!here || !from) return;
      const then = isLast ? null : at[row + 1]![side];
      const arrives = isLast && joins[side];
      const to = then ? bands[row + 1]![side]! : arrives ? arrivals.get(side)! : from;
      const goesOn = then?.step === here.step;
      stretches.push({
        stream: side,
        step: here.step,
        from,
        to,
        starts: here.stands && here.step === 0 && !empty(from),
        foot: goesOn || empty(to) ? "on" : then || arrives ? "tongue" : "end",
        short: then || arrives || (isLast && joined.steps.length === 0) ? 0 : ended,
        open: here.step < open[side]!,
        deep: doorDeep(side, here.step),
        below: arrives
          ? { stream: "joined", step: 0, deep: joinedDeep(0) }
          : then && !goesOn
            ? { stream: side, step: then.step, deep: doorDeep(side, then.step) }
            : null,
      });
    });
    if (isLast && rest > 0) {
      const [first, second] = bands[row]!.filter((band) => band !== null);
      // Out of the ground between two streams, or a little before the first: at its bank it would
      // look like a part of it that splits off.
      const spring =
        beside && first && second
          ? (first[1] + second[0]) / 2
          : Math.max(0, (first?.[0] ?? 0) - GAP);
      stretches.push({
        stream: "rest",
        step: 0,
        from: [spring, spring],
        to: arrivals.get("rest")!,
        starts: false,
        foot: "tongue",
        short: 0,
        open: false,
        deep: DEEP.door,
        below: { stream: "joined", step: 0, deep: joinedDeep(0) },
      });
    }
    return {
      doors: at[row]!.map((here) => (here?.stands ? here.step : null)),
      joined: null,
      stretches: stretches.filter(flows),
    };
  });

  joined.steps.forEach((_, step) => {
    const from = joinedBand(step);
    const isLast = step === joined.steps.length - 1;
    const to = isLast ? from : joinedBand(step + 1);
    const stretch: RiverStretch = {
      stream: "joined",
      step,
      from,
      to,
      starts: step === 0 && !anyJoins && !empty(from),
      foot: isLast ? "end" : empty(to) ? "on" : "tongue",
      short: 0,
      open: step < joinedOpen,
      deep: joinedDeep(step),
      below: isLast ? null : { stream: "joined", step: step + 1, deep: joinedDeep(step + 1) },
    };
    result.push({
      doors: doors.map(() => null),
      joined: step,
      stretches: [stretch].filter(flows),
    });
  });
  return result;
}

/** What the joined step counts beyond its doors, however little it is; 0 where it does not. */
export function unnamedPart(doors: readonly RiverFlow[], joined: RiverFlow): number {
  const parts = doors
    .filter((door) => door.joins !== false && door.steps.length > 0)
    .map((door) => amountOf(door.steps.at(-1)!.value));
  if (parts.length === 0) return 0;
  const whole = amountOf(joined.steps[0]?.value ?? 0);
  return Math.max(0, whole - parts.reduce((all, part) => all + part, 0));
}
