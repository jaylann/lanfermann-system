/**
 * Where the words of a slider's marks stand, and the threads that tie them to the scale.
 *
 * Words are wider than the marks are apart, so they are pushed out of each other's way, and how
 * far depends on the slider's width, which nobody measures: a server draws the final picture. So
 * they are laid out once for each of a few widths (`SLIDER_MARK_TIERS`), every different result is
 * drawn, and a container query shows the one that fits (`slider-marks`, src/styles/slider.css).
 * Each layout is worked out for the narrowest slider of its tier: marks only move apart as it
 * grows, so what does not touch there never does.
 *
 * Two forms:
 *
 * - The fan: each value over its words, all in one row, tied by a thread that leans as far as the
 *   words were pushed. Words wrap before they push their neighbours far.
 * - The stair, where a thread of the fan would lie flat: one line each on straight threads, in as
 *   few rows as it takes, none of them on a thread.
 *
 * Pure and server-safe. All in px at a root font size of 16px, from the left end of the scale.
 */
import { textWidth, wrapped } from "@/internal/text-width";

/**
 * The narrowest scale of each tier; `slider-marks` in `slider.css` has the same ones. They are
 * close where phones and columns are: words are laid out for the narrow end, and there every few
 * pixels decide whether they fit. In the first one nothing can be placed, so it is a list.
 */
export const SLIDER_MARK_TIERS = [
  0, 160, 190, 220, 250, 275, 290, 300, 320, 340, 360, 385, 410, 435, 460, 490, 520, 545, 600, 700,
  850, 1050,
] as const;

/** A mark as it is written. */
export type WrittenMark = {
  /** Its place on the scale, from 0 to 1. */
  at: number;
  /** The value as it is written: „20 cm“. */
  figure: string;
  /** What stands there: „mindestens“. */
  word: string;
  /** Its value lies past the scale, so it stands at the end. */
  beyond: boolean;
  /** Its thread stands straight before another one's does. */
  goal: boolean;
  /** Where the value stood. Its disc and the goal's stroke keep their place, a ring gives way. */
  origin: boolean;
};

/** Where the words of a mark stand, from the mark's own place. A list's stand in the flow. */
export type LaidWords = {
  left: number;
  width: number;
  /** Where its thread leaves the scale: a hair beside the mark where another one is near. */
  from: number;
  /** Where its thread reaches the words. */
  tie: number;
  row: number;
  /** The lines under the figure; in a stair the first one begins with the figure. */
  lines: readonly string[];
  /** The edge its words hang from: there a width that was reckoned wrong is not seen. */
  align: "start" | "center" | "end";
};

export type MarksLayout = {
  form: "fan" | "stair" | "list";
  /** The tiers it is for, by their place in `SLIDER_MARK_TIERS`. */
  tiers: readonly number[];
  /** One for each mark, in the same order. */
  words: readonly LaidWords[];
};

type Laid = Omit<MarksLayout, "tiers">;

/** `text-sm`, in px. */
const SIZE = 13.5;
/** How far words may reach past the scale: to the trough's own ends. */
export const OVER = 9;
/** No narrower than this: with the room beside them (`REACH`) that is a finger's 44px. */
const LEAST = 32;
/** The room around the words that belongs to the press, at each end of a line. */
export const REACH = 6;
/** The size of a mark on the scale. */
const DISC = 6;
/** How far past the end the thread of an arrow hangs: under its head. */
const HEAD = 7;
/** The least room between two in a row, in a fan and in a stair. */
const GAP = { fan: 2 * REACH, stair: 14 };
/** The least room between a line of a stair and the thread that passes it. */
const CLEAR = 5;
/**
 * A thread leans by 34px at most, or it lies flat; and by 8px at least, or it looks crooked:
 * where less would do, the words stand on their mark and their neighbours give way.
 */
const LEAN = { most: 34, least: 8 };
/** A usual width in the first tier, for the discs of its list. */
const TIGHT = 140;
/** Words this far beside a straight thread look as if they stood on it. */
const HAIR = 3;
/** The rooms words are wrapped to, in a fan and in a stair, the widest first. */
const ROOMS = {
  fan: [1000, 140, 125, 110, 100, 90, 80, 72, 66, 60, 54, 48],
  stair: [1000, 170, 150, 130, 115, 100, 88, 76],
} as const;

/** The nearest half pixel. */
const half = (value: number) => Math.round(2 * value) / 2;
const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);
const widest = (lines: readonly string[]) =>
  Math.max(LEAST, ...lines.map((line) => textWidth(line, SIZE)));

/**
 * Boxes in one row, each as near as it can be to the left edge it wants, none closer to the next
 * than `gap`, all between `from` and `to`. Neighbours that push each other share the push. Null
 * where they do not fit.
 */
function spread(
  wants: readonly number[],
  widths: readonly number[],
  from: number,
  to: number,
  gap: number,
): number[] | null {
  if (sum(widths) + gap * (widths.length - 1) > to - from + 0.01) return null;
  type Run = { items: number[]; width: number; left: number };
  const settle = (items: number[]): Run => {
    let offset = 0;
    let wanted = 0;
    for (const item of items) {
      wanted += wants[item]! - offset;
      offset += widths[item]! + gap;
    }
    const width = offset - gap;
    return { items, width, left: Math.min(to - width, Math.max(from, wanted / items.length)) };
  };
  const runs: Run[] = [];
  for (const item of wants.keys()) {
    runs.push(settle([item]));
    while (runs.length > 1) {
      const [before, last] = [runs.at(-2)!, runs.at(-1)!];
      if (before.left + before.width + gap <= last.left) break;
      runs.splice(-2, 2, settle([...before.items, ...last.items]));
    }
  }
  const lefts: number[] = [];
  for (const run of runs) {
    let left = run.left;
    for (const item of run.items) {
      lefts[item] = left;
      left += widths[item]! + gap;
    }
  }
  return lefts;
}

/** The same around boxes that are pinned to a left edge; null too where the pinned don't fit. */
function spreadAround(
  pins: ReadonlyMap<number, number>,
  wants: readonly number[],
  widths: readonly number[],
  from: number,
  to: number,
  gap: number,
): number[] | null {
  const lefts: number[] = [];
  let [edge, begin] = [from, 0];
  for (const box of [...[...pins.keys()].toSorted((a, b) => a - b), wants.length]) {
    const at = pins.get(box) ?? to + gap;
    if (pins.has(box) && (at < edge - 0.01 || at + widths[box]! > to + 0.01)) return null;
    if (box > begin) {
      const part = [wants.slice(begin, box), widths.slice(begin, box)] as const;
      const laid = spread(...part, edge, at - gap, gap);
      if (!laid) return null;
      lefts.push(...laid);
    }
    if (!pins.has(box)) break;
    lefts.push(at);
    [edge, begin] = [at + widths[box]! + gap, box + 1];
  }
  return lefts;
}

/**
 * Spread so that no box is pushed by more than a hair and less than `LEAN.least`: it stands where it
 * wants to, a goal's before others, or a hair beside that. Where it can't it is pushed all of
 * `LEAN.least`, unless it is flush with an end.
 */
function spreadStraight(
  wants: readonly number[],
  widths: readonly number[],
  room: readonly [from: number, to: number, gap: number],
  boxes: readonly { goal: boolean; flush: boolean }[],
): number[] | null {
  const between = (pins: ReadonlyMap<number, number>) => spreadAround(pins, wants, widths, ...room);
  let pins: ReadonlyMap<number, number> = new Map();
  let best = between(pins);
  while (best) {
    const push = best.map((left, index) => left - wants[index]!);
    const crooked = [...push.keys()]
      .filter((index) => {
        const by = Math.abs(push[index]!);
        return by > HAIR + 0.01 && by < LEAN.least - 0.01;
      })
      .toSorted((a, b) => {
        const more = Math.abs(push[a]!) - Math.abs(push[b]!);
        return Math.abs(more) > 1 ? more : Number(boxes[b]!.goal) - Number(boxes[a]!.goal) || more;
      });
    const pinned = (index: number, by: number) => new Map([...pins, [index, wants[index]! + by]]);
    const towards = (index: number, by: number) => pinned(index, Math.sign(push[index]!) * by);
    const next = [
      ...crooked.flatMap((index) => [pinned(index, 0), towards(index, HAIR)]),
      ...crooked.filter((index) => !boxes[index]!.flush).map((index) => towards(index, LEAN.least)),
    ].find((some) => between(some) !== null);
    if (!next) break;
    pins = next;
    best = between(pins);
  }
  return best;
}

/**
 * Where the discs stand: at their marks, and two that would touch a hair apart, both whole. The
 * thumb stands over the one it began at and the way ends at the goal, so these two keep their place
 * where they can.
 */
function discsOf(marks: readonly WrittenMark[], width: number): number[] {
  const middle = (DISC + 1) / 2;
  const wants = marks.map(({ at }) => at * width - middle);
  const boxes = marks.map(() => DISC + 1);
  const room = [-middle - 1, width + middle + 1, 0] as const;
  const kept = new Map(
    marks.flatMap(({ goal, origin }, index) => (goal || origin ? [[index, wants[index]!]] : [])),
  );
  const lefts = spreadAround(kept, wants, boxes, ...room) ?? spread(wants, boxes, ...room);
  return (lefts ?? wants).map((left) => left + middle);
}

/** Where threads leave the scale: from the disc, or from the head of an arrow past the end. */
const necksOf = (marks: readonly WrittenMark[], width: number) =>
  discsOf(marks, width).map((x, index) => {
    const { beyond, at } = marks[index]!;
    return beyond ? x + (at === 0 ? -HEAD : HEAD) : x;
  });

type Block = { lines: readonly string[]; width: number };
/**
 * The words of each mark wrapped to each of the rooms: the same block where the lines are the
 * same, null where a word alone is wider.
 */
type Blocks = readonly (readonly (Block | null)[])[];

const blocksOf = (
  texts: readonly string[],
  rooms: readonly number[],
  figures?: readonly string[],
) =>
  texts.map((text, index) => {
    let last: Block | null = null;
    return rooms.map((room) => {
      const lines = text ? wrapped(text, SIZE, room) : [];
      if (!lines) return null;
      if (last?.lines.length !== lines.length || last.lines.some((line, i) => line !== lines[i]))
        last = { lines, width: widest(figures ? [figures[index]!, ...lines] : lines) };
      return last;
    });
  });

/** The blocks at one room each, or null where one has none. */
const picked = (blocks: Blocks, rooms: readonly number[]): Block[] | null => {
  const found = rooms.map((room, index) => blocks[index]![room] ?? null);
  return found.every((block) => block !== null) ? found : null;
};

/** The rows of a stair: which side of its thread each stands on, and how far down. */
type Rows = { ends: readonly boolean[]; rows: readonly number[]; cost: number };

/** Up to so many marks everything is tried; with more, only what a reader would try first. */
const TRIED = 6;

/** Which marks of `n` have their words left of the thread: every choice worth trying. */
function sidesOf(n: number): boolean[][] {
  const marks = Array.from({ length: n }, (_, index) => index);
  if (n <= TRIED)
    return Array.from({ length: 2 ** n }, (_, bits) => marks.map((i) => ((bits >> i) & 1) === 1));
  // Those that change side once: what is flipped stands at an end.
  return marks.flatMap((turn) => [marks.map((i) => i < turn), marks.map((i) => i >= turn)]);
}

/** The row of each when it stands below all of its `below`, as far up as it can; null in a circle. */
function rowsBelow(below: readonly (readonly number[])[]): number[] | null {
  const rows = below.map(() => 0);
  for (let moved = true; moved;) {
    moved = false;
    for (const [one, others] of below.entries())
      for (const other of others)
        if (rows[one]! <= rows[other]!) {
          rows[one] = rows[other]! + 1;
          if (rows[one] >= below.length) return null;
          moved = true;
        }
  }
  return rows;
}

/**
 * The rows for lines of these widths, or null where they find none. Words begin at their thread,
 * all on the same side of it, and only one that would run past the slider's end, or that saves a
 * row, stands on the other. No line lies on a thread on its way further down: what it covers
 * stands above it.
 */
function rowsOf(
  threads: readonly number[],
  widths: readonly number[],
  width: number,
  sides: readonly (readonly boolean[])[],
): Rows | null {
  const n = threads.length;
  let best: Rows | null = null;
  const consider = (ends: readonly boolean[]) => {
    const lefts = ends.map((end, i) => threads[i]! + (end ? 1 - widths[i]! : 0));
    const rights = lefts.map((left, i) => left + widths[i]!);
    if (lefts.some((left) => left < -OVER) || rights.some((right) => right > width + OVER)) return;
    const flipped = ends.filter(Boolean).length;
    const side = Math.min(1.5 * flipped, 1.5 * n - 1.3 * flipped);
    const visit = (below: readonly (readonly number[])[]) => {
      const rows = rowsBelow(below);
      if (!rows) return;
      const last = 100 * Math.max(...rows);
      if (best && last >= best.cost) return;
      // Two that touch in one row: either may be the one that goes down.
      for (let one = 1; one < n; one++)
        for (let two = 0; two < one; two++) {
          if (rows[one] !== rows[two]) continue;
          if (lefts[one]! >= rights[two]! + GAP.stair || lefts[two]! >= rights[one]! + GAP.stair)
            continue;
          visit(below.with(one, [...below[one]!, two]));
          if (n <= TRIED) visit(below.with(two, [...below[two]!, one]));
          return;
        }
      const turns = rows.filter(
        (row, i) => i > 1 && (rows[i - 1]! - rows[i - 2]!) * (row - rows[i - 1]!) < 0,
      );
      // Rows first; then one side, short threads, and a stair that goes one way.
      const cost = last + side + 0.3 * sum(rows) + 0.8 * turns.length;
      if (!best || cost < best.cost - 1e-9) best = { ends, rows, cost };
    };
    const covered = (one: number) =>
      [...threads.keys()].filter(
        (two) =>
          two !== one &&
          threads[two]! > lefts[one]! - CLEAR &&
          threads[two]! < rights[one]! + CLEAR,
      );
    visit([...threads.keys()].map(covered));
  };
  for (const ends of sides) consider(ends);
  return best;
}

/** One line each, on straight threads. Where that finds no way past the threads, words wrap. */
function layStair(marks: readonly WrittenMark[], blocks: Blocks, width: number): Laid {
  const xs = marks.map(({ at }) => at * width);
  const threads = necksOf(marks, width);
  const sides = sidesOf(marks.length);
  const at = (rooms: readonly number[]) => {
    const lines = picked(blocks, rooms);
    const found =
      lines &&
      rowsOf(
        threads,
        lines.map((block) => block.width),
        width,
        sides,
      );
    if (!found) return null;
    const last = Math.max(...found.rows);
    let high = 0;
    for (let row = 0; row <= last; row++)
      high += Math.max(
        ...lines.map((block, index) => (found.rows[index] === row ? block.lines.length : 1)),
      );
    // How high it stands, and what the rows cost beside that.
    return { ...found, lines, cost: (found.cost % 100) + (18 * high + 4 * last) / 11 };
  };
  let rooms: number[] = [];
  let laid: ReturnType<typeof at> = null;
  for (let room = 0; room < ROOMS.stair.length && !laid; room++)
    laid = at((rooms = marks.map(() => room)));
  if (!laid) return listed(marks, width);
  // A line is broken only where that saves room or nothing else does.
  for (const index of marks.keys()) {
    if (laid.lines[index]!.lines.length < 2) continue;
    const next = at(rooms.with(index, 0));
    if (!next || next.cost > laid.cost + 0.5) continue;
    laid = next;
    rooms = rooms.with(index, 0);
  }
  const { lines, ends, rows } = laid;
  return {
    form: "stair",
    words: lines.map((block, index) => {
      const [tie, end] = [half(threads[index]! - xs[index]!), ends[index]!];
      const left = tie + (end ? 1 - block.width : 0);
      return { ...block, left, tie, from: tie, row: rows[index]!, align: end ? "end" : "start" };
    }),
  };
}

const lineOf = ({ figure, word }: WrittenMark) => (word ? `${figure} ${word}` : figure);

/**
 * A list without threads, where no stair is found: marks on the very same place, names longer than
 * the room between threads, a slider narrower than any phone.
 */
function listed(marks: readonly WrittenMark[], width: number): Laid {
  const wide = Math.max(width, TIGHT);
  const discs = discsOf(marks, wide);
  return {
    form: "list",
    words: marks.map((mark, row): LaidWords => {
      const from = half(discs[row]! - mark.at * wide);
      return { lines: [lineOf(mark)], width: LEAST, left: 0, tie: from, from, row, align: "start" };
    }),
  };
}

/** Values over their words in one row, or null where a thread would lie flat. */
function layFan(marks: readonly WrittenMark[], blocks: Blocks, width: number): Laid | null {
  const xs = marks.map(({ at }) => at * width);
  const necks = necksOf(marks, width);
  const figures = marks.map(({ figure }) => textWidth(figure, SIZE));
  const at = (rooms: readonly number[]) => {
    const lines = picked(blocks, rooms);
    if (!lines) return null;
    const boxes = lines.map(({ width: wide }, index): Pick<LaidWords, "align"> & { on: number } => {
      // At the slider's ends the words stand flush, so that the figure is still under its mark.
      if (necks[index]! - wide / 2 < -OVER) return { on: figures[index]! / 2, align: "start" };
      if (necks[index]! + wide / 2 > width + OVER)
        return { on: wide - figures[index]! / 2, align: "end" };
      return { on: wide / 2, align: "center" };
    });
    const wants = necks.map((x, index) => x - boxes[index]!.on);
    const widths = lines.map((block) => block.width);
    const lefts = spreadStraight(
      wants,
      widths,
      [-OVER, width + OVER, GAP.fan],
      marks.map(({ goal }, index) => ({ goal, flush: boxes[index]!.align !== "center" })),
    );
    if (!lefts) return null;
    const words = lines.map((block, index): LaidWords => {
      const { on, align } = boxes[index]!;
      const from = half(necks[index]! - xs[index]!);
      const push = Math.round(lefts[index]! - wants[index]!);
      // At the slider's ends the figure may stand a little beside its thread, which stays straight.
      const flush = Math.abs(push) <= (align === "center" ? HAIR : LEAN.least - 1);
      // Half a px on: the middle of a thread 1px wide.
      const left = from + push + 0.5 - on;
      return { ...block, left, from, tie: flush ? from : from + push, align, row: 0 };
    });
    const pushes = words.map(({ tie, from }) => Math.abs(tie - from));
    const far = Math.max(...pushes);
    const tall = Math.max(...lines.map((block) => block.lines.length));
    return { words, lines, far, total: sum(pushes), cost: Math.max(far, 20) + 14 * tall };
  };
  let rooms: number[] = [];
  let laid: ReturnType<typeof at> = null;
  for (const room of ROOMS.fan.keys()) {
    // The same lines as in the room before lie as they did there.
    if (room > 0 && blocks.every((block) => block[room] === block[room - 1])) continue;
    const each = marks.map(() => room);
    const next = at(each);
    if (next && next.far <= LEAN.most && (!laid || next.cost < laid.cost))
      [laid, rooms] = [next, each];
  }
  if (!laid) return null;
  // A word that pushes no one stays on as few lines as it can.
  for (const index of marks.keys())
    for (let room = 0; room < rooms[index]!; room++) {
      if (blocks[index]![room] === blocks[index]![rooms[index]!]) break;
      const next = at(rooms.with(index, room));
      if (!next || next.far > Math.max(laid.far, 20) || next.total > laid.total + 1) continue;
      rooms = rooms.with(index, room);
      laid = next;
      break;
    }
  return { form: "fan", words: laid.words };
}

/** The marks, from the left, laid out for every tier; tiers that come out alike share a layout. */
export function laySliderMarks(marks: readonly WrittenMark[]): MarksLayout[] {
  if (marks.length === 0) return [];
  const words = blocksOf(
    marks.map(({ word }) => word),
    ROOMS.fan,
    marks.map(({ figure }) => figure),
  );
  const lines = blocksOf(marks.map(lineOf), ROOMS.stair);
  const layouts = new Map<string, Laid & { tiers: number[] }>();
  SLIDER_MARK_TIERS.forEach((width, tier) => {
    const laid = layFan(marks, words, width) ?? layStair(marks, lines, width);
    const same = JSON.stringify(laid);
    const known = layouts.get(same);
    if (known) known.tiers.push(tier);
    else layouts.set(same, { ...laid, tiers: [tier] });
  });
  return [...layouts.values()];
}
