import type { PlotScale } from "@/internal/chart/plot-aside";
import { share } from "@/internal/chart/scale";

/**
 * How a `Shortfall` is laid out, apart from its markup: what the steps add up to, which of them stand
 * alone and which share a place, and where everything stands. Plain functions, server-safe, tested on
 * numbers; the outlines they lead to are in `shapes.ts`.
 */

/** A step as the drawing reads it. */
export type Step = {
  key: string;
  name: string;
  /** What it brings; `null` where nobody knows. */
  value: number | null;
  /** Whether it brings that at most, as is taken for granted, or about that much. */
  kind?: "most" | "about";
  /** The language its name is in, where that is not the page's. */
  lang?: string;
};

/** What a step fills: nothing where its value is not known, is nought or is below it. */
export const amountOf = ({ value }: Step): number => (value === null ? 0 : Math.max(0, value));

/** Whether what steps bring together is an estimate, as at least one of them is said to be. */
export const isAbout = (steps: readonly Step[]): boolean =>
  steps.some((step) => step.kind === "about" && amountOf(step) > 0);

export const sumOf = (steps: readonly Step[]): number =>
  steps.reduce((sum, step) => sum + amountOf(step), 0);

/**
 * How the steps and what is missing compare:
 * - `open`: something is missing even with every step.
 * - `exact`: they bring just what is missing.
 * - `over`: they bring more.
 * - `reached`: nothing is missing, with no step at all.
 */
export type GapState = "open" | "exact" | "over" | "reached";

export type Gap = {
  from: number;
  to: number;
  /** From where it ends up to the goal, never below nought. */
  missing: number;
  /** What all steps bring together. */
  total: number;
  state: GapState;
  /** How far the steps stay under the goal, or how far they go over it. */
  rest: number;
  /** The amounts are places in a ranking: the goal is the smaller number, and a step climbs. */
  ranks: boolean;
};

/**
 * `far` is how far two amounts lie apart as they are written (`farApart`): an end that reads as the goal
 * is there, and steps that read as what is missing bring just that, so nobody reads „0 € fehlen“, nor
 * „1 € fehlt“ from 1.000 € to 1.000 €. An amount that is no number has reached nothing.
 */
export function gapOf(
  from: number,
  to: number,
  steps: readonly Step[],
  ranks = false,
  far = (one: number, other: number) => Math.abs(one - other),
): Gap {
  const missing = (ranks ? from <= to : to <= from) ? 0 : far(from, to);
  const total = sumOf(steps);
  // Amounts with decimals do not add up exactly, and what is over then may be a cent on paper.
  const noise = 1e-9 * Math.max(Math.abs(to), Math.abs(from), total);
  const isEven = Math.abs(Math.abs(to - from) - total) <= noise;
  // Over the first place there is none, however much the steps bring.
  const most = ranks ? Math.min(total, Math.max(missing, from - 1)) : total;
  const rest = missing !== 0 && isEven ? 0 : far(missing, most);
  const compared = rest === 0 ? "exact" : total > missing ? "over" : "open";
  return { from, to, missing, total, state: missing === 0 ? "reached" : compared, rest, ranks };
}

/** Where it ends with so much more: higher up, or on a better place, of which the first is the last. */
export const endWith = ({ from, ranks }: Pick<Gap, "from" | "ranks">, amount: number): number =>
  ranks ? Math.min(from, Math.max(1, from - amount)) : from + amount;

/** Whether the goal stands on a bar that begins at the end: not one that was passed without a step. */
export const isAhead = ({ from, to, ranks }: Gap): boolean => (ranks ? to <= from : to >= from);

// --- the measure: the steps as one pile, the picked ones first --------------------------------------

/** One stretch of the pile: a step, or several small ones as one. */
export type Piece = {
  key: string;
  steps: readonly Step[];
  from: number;
  to: number;
  lit: boolean;
};

/**
 * The steps that are large enough for a piece of their own, and those smaller than `least`, that share
 * one. Where these alone would be too thin to be seen, the last of the large ones joins them.
 */
function sorted(steps: readonly Step[], least: number): { large: Step[]; small: Step[] } {
  const large = steps.filter((step) => amountOf(step) >= least);
  const small = steps.filter((step) => amountOf(step) < least);
  if (small.length > 0 && sumOf(small) < least && large.length > 0) small.unshift(large.pop()!);
  return { large, small };
}

/** The key of the piece the small steps share that are not picked. */
export const SMALL = "small";

/**
 * The steps on top of each other from 0, the picked ones first, so what they bring reads against the
 * whole. Those smaller than `least` share one piece, the picked ones as well as the others: as slivers
 * of their own they would be stripes. A step of nought or of unknown size has no piece.
 */
export function pile(steps: readonly Step[], picked: ReadonlySet<string>, least = 0): Piece[] {
  const sized = steps.filter((step) => amountOf(step) > 0);
  const [lit, rest] = [true, false].map((on) =>
    sized.filter(({ key }) => picked.has(key) === on),
  ) as [Step[], Step[]];
  const [first, then] = [sorted(lit, least), sorted(rest, least)];
  const groups: { key?: string; steps: Step[]; lit: boolean }[] = [
    ...first.large.map((step) => ({ steps: [step], lit: true })),
    { steps: first.small, lit: true },
    ...then.large.map((step) => ({ steps: [step], lit: false })),
    { key: SMALL, steps: then.small, lit: false },
  ];
  let top = 0;
  return groups
    .filter(({ steps: list }) => list.length > 0)
    .map(({ key, steps: list, lit: on }) => {
      const from = top;
      top += sumOf(list);
      return { key: key ?? `step ${list[0]!.key}`, steps: list, from, to: top, lit: on };
    });
}

// --- the fan: a chip per step -----------------------------------------------------------------------

/** What one chip stands for: a step, the steps there is no chip for, or those nobody can size. */
export type Branch = {
  key: string;
  kind: "one" | "rest" | "unknown";
  steps: readonly Step[];
  from: number;
  to: number;
  /** Those of its steps that are picked. */
  picked: readonly Step[];
  /** How much of its stretch is lit, from its start: what its picked steps bring. */
  lit: number;
};

/**
 * In the caller's order, always, so a chip never moves away from under a finger. Steps smaller than
 * `least` and those there is no chip left for (`room`) share the last one; the unknown never hide in a
 * sum, so where they are several they share a chip of their own.
 */
export function branches(
  steps: readonly Step[],
  picked: ReadonlySet<string>,
  room: number,
  least = 0,
): Branch[] {
  const known = steps.filter(({ value }) => value !== null);
  const unknown = steps.filter(({ value }) => value === null);
  const places = Math.max(1, room - (unknown.length > 0 ? 1 : 0));
  const large = known.filter((step) => amountOf(step) >= least);
  // One small step keeps its own chip: a chip that says „1 weiterer“ would say less in the same room.
  const crowded = known.length - large.length > 1 || known.length > places;
  const shown = crowded ? large.slice(0, places - 1) : known;
  const rest = known.filter((step) => !shown.includes(step));
  let top = 0;
  const branch = (key: string, kind: Branch["kind"], list: readonly Step[]): Branch => {
    const from = top;
    top += sumOf(list);
    const on = list.filter((step) => picked.has(step.key));
    return { key, kind, steps: list, from, to: top, picked: on, lit: sumOf(on) };
  };
  return [
    ...shown.map((step) => branch(`step ${step.key}`, "one", [step])),
    ...(rest.length > 0 ? [branch("rest", "rest", rest)] : []),
    ...(unknown.length === 1 ? [branch(`step ${unknown[0]!.key}`, "one", unknown)] : []),
    ...(unknown.length > 1 ? [branch("unknown", "unknown", unknown)] : []),
  ];
}

/** Whether a branch has a size to be drawn, and is not only a dashed line. */
export const isSized = ({ steps }: Pick<Branch, "steps">) =>
  steps.some(({ value }) => value !== null);

// --- places, standing -------------------------------------------------------------------------------

/** Where a value stands on the plot, in px from its top, never outside it. */
export function level(value: number, { domain, height }: PlotScale): number {
  const up = share(value, domain);
  return height * (1 - Math.min(1, Math.max(0, up)));
}

/** The bar's width, and its height where it lies. */
export const BAR = { up: 15, along: 12 } as const;
/** A line of `text-xs`, in px. */
export const LINE = 16;
/** The figure with one line of words, as they stand under the chips; in the narrow form with two. */
const FIGURE = 54;
/** What each line of words more takes. */
const WORDING = { wide: 20, narrow: 16 } as const;
/**
 * From the goal down to the middle of the first chip under the figure and its words.
 */
const HEAD = { wide: 100, narrow: 96 } as const;
/** The same where there is no chip: so much of it that the words stand in the plot. */
const BARE = { wide: 48, narrow: 56 } as const;
/** From the goal down to the figure, and from there to under its words. */
const WORDS = { top: 13, height: 46 } as const;
/** From one chip's middle to the next: 8px between two, or a finger's room in the narrow form. */
export const PITCH = { wide: 32, narrow: 40 } as const;
export const CHIP = 24;
/** What parts two pieces and their bands: one cut of the ground through both. */
export const CUT = { up: 1, along: 2 } as const;
/** The least of the open rest that is seen under the goal's mark: 3px of it, clear of piece and mark. */
export const OPEN = { up: CUT.up + 3 + 1, along: CUT.along + 3 + 2 } as const;
/**
 * The room between the chips and what stands under them; beside the lowest chip a name of three lines
 * reaches down into it.
 */
const UNDER = { wide: 22, narrow: 12 } as const;
/** From the goal's name to the middle of a chip over or under it: 8px clear of both. */
const CLEAR = 5 + 8 + CHIP / 2;
/** What the last line keeps from the plot's foot, where the chart has its axis. */
const FOOT = 6;
/** What of these three is given up where the plot is short, before anything leaves its level. */
const GIVEN = { head: 8, under: 8, foot: 3 } as const;

/** A chip of the standing fan and its stretch of the bar, in px from the plot's top. */
export type Placed = Branch & {
  top: number;
  foot: number;
  centre: number;
  /** Where the middle of its band meets the chip: at the chip's, or level where that is all but so. */
  meets: number;
  /** Half of how wide its band meets the chip. */
  half: number;
};

export type StandingFan = {
  goal: number;
  foot: number;
  head: number;
  placed: readonly Placed[];
  /** Whether the figure stands beside the open stretch, over the chips, or under them. */
  beside: boolean;
  /** The top edge of the figure. */
  figure: number;
  /** Whether the goal has a name at its mark, or else in the words of the figure. */
  named: boolean;
  /**
   * The middle of that name: on its mark, or over the figure where that had to move up. At the plot's
   * head half of it stands over that, as the axis writes its values.
   */
  name: number;
  /** The top edge of the lines that say where it ends. */
  ends: number;
  /** Whether those lines stand clear of the bar, on its right: it reaches down beside them. */
  clear: boolean;
};

/**
 * Where the parts of a standing fan stand. The figure stands beside the open stretch where that is
 * tall enough, with the chips under it; else the chips come first and the figure under them. The
 * lowest piece has the lowest chip, so no two bands cross. Where the plot ends too early for all of it,
 * near the foot of a long scale, texts and chips move up together. `lines` is how many lines say
 * where it ends, under it all, and `words` how many the words of the figure take. A plot of 200px or
 * more holds it.
 */
export function standingFan(
  gap: Gap,
  steps: readonly Step[],
  picked: ReadonlySet<string>,
  plot: PlotScale,
  { narrow = false, lines = 2, figure = true, named = true, words = 0 } = {},
): StandingFan {
  const form = narrow ? "narrow" : "wide";
  // Over the chips both forms have room for two lines.
  const told = figure ? FIGURE + Math.max(0, words - (narrow ? 2 : 1)) * WORDING[form] : 0;
  const more = Math.max(0, words - 2) * WORDING[form];
  const pitch = PITCH[form];
  const goal = level(gap.to, plot);
  const foot = level(gap.from, plot);
  const head = level(endWith(gap, gap.total), plot);
  const open = gap.state === "open" && figure;
  // The middles of the highest and the lowest chip there is room for with the figure over the chips or
  // under them, and how far all of it has to move up for two of them: a step, and one for the rest.
  const reach = (over: boolean, short: boolean) => {
    const given = short ? GIVEN : { head: 0, under: 0, foot: 0 };
    const apart = UNDER[form] - (narrow ? 0 : given.under);
    const edge = lines > 0 ? FOOT - given.foot : 0;
    const above = steps.length === 0 ? BARE[form] + more : HEAD[form] + more - given.head;
    // Under the goal's name, or else as near as the pile's end is.
    const under = named && gap.state === "open" ? goal + CLEAR : Math.min(goal, head) + 18;
    const upper = over ? goal + above : under;
    const texts = (over ? 0 : told) + lines * LINE;
    const floor = plot.height - CHIP / 2 - (texts > 0 ? apart + texts + edge : 0);
    const lift = Math.max(0, upper + (steps.length > 1 ? pitch : 0) - floor);
    return { over, lift, highest: upper - lift, floor, apart, edge };
  };
  const roomy = (over: boolean) => {
    const made = reach(over, false);
    return made.lift > 0 ? reach(over, true) : made;
  };
  // Beside the open stretch where that is tall enough for the figure, else under the chips. Near the
  // foot of the plot neither has room there: then the figure stands over the bar, and the chips too.
  const over = roomy(true);
  const under = roomy(false);
  const overAll = under.lift > 0 && head >= goal - over.lift + WORDS.top + WORDS.height;
  const beside = open && (head - goal >= 60 || overAll);
  const { lift, highest, floor: lowest, apart: least, edge } = beside ? over : under;
  const most = narrow ? 3 : 7;
  const room = Math.min(most, Math.floor((lowest - highest) / pitch + 1e-6) + 1);
  const thin = (2 / plot.height) * Math.abs(plot.domain[1] - plot.domain[0]);
  const drawn = branches(steps, picked, room, thin);
  const tall = Math.max(0, drawn.length - 1) * pitch;
  // What the chips leave of their room goes back between them and the texts under them.
  const back = Math.max(0, Math.min(UNDER[form] - least, lowest - tall - highest));
  const [floor, apart] = [lowest - back, least + back];
  // Around the middle of the steps, as far as there is room.
  const about = Math.min(floor - tall, Math.max(highest, (head + foot) / 2 - tall / 2));
  // A goal that lies under the end is named at its mark where the chips have room over that name, and
  // the texts under it.
  const clearOfGoal = goal - CLEAR - tall;
  const texted = apart + told + lines * LINE + edge;
  const passed =
    named &&
    gap.state === "reached" &&
    goal - foot >= 10 &&
    clearOfGoal >= CHIP / 2 &&
    goal + LINE / 2 + texted <= plot.height;
  const first = passed ? Math.min(about, clearOfGoal) : about;

  // How near the goal the last piece may come, so that the open rest is seen.
  const nearest = gap.state === "open" ? goal + OPEN.up : 0;
  let last = Infinity;
  const placed = drawn.map((branch, index): Placed => {
    // On its level, or on the piece before it, where that is thicker than its amount.
    const low = Math.min(level(endWith(gap, branch.from), plot), last) - (index > 0 ? CUT.up : 0);
    const high = level(endWith(gap, branch.to), plot);
    // Never too thin to be seen.
    const top = Math.min(low - (index === 0 ? 2 : 1), Math.max(high, nearest));
    if (branch.to > branch.from) last = top;
    const centre = Math.round(first) + (drawn.length - 1 - index) * pitch;
    const middle = (top + low) / 2;
    return {
      ...branch,
      top,
      foot: low,
      centre,
      meets: Math.abs(centre - middle) < 2.5 ? middle : centre,
      half: Math.min(8, Math.max(0.75, (low - top) / 2)),
    };
  });

  const bottom =
    placed.length > 0
      ? placed[0]!.centre + CHIP / 2
      : beside
        ? goal - lift + WORDS.top + WORDS.height + more
        : goal;
  const below = Math.max(foot, bottom, passed ? goal + LINE / 2 : 0);
  // Under the bar where the plot has room there, else beside its foot.
  const clear = !passed && below + (plot.height - floor - CHIP / 2) > plot.height + 0.5;
  // Without a chip nothing has held the texts inside the plot yet.
  const texts = Math.min(
    (clear ? bottom : below) + apart,
    plot.height - (beside ? 0 : told) - lines * LINE - edge,
  );
  return {
    goal,
    foot,
    head,
    placed,
    beside,
    figure: beside ? goal - lift + WORDS.top : texts,
    named: named && (gap.state === "open" || passed),
    // On its mark, or over it as far as the highest chip had to come near.
    name: Math.max(
      0,
      beside ? goal - lift : passed ? goal : Math.min(goal, first - CHIP / 2 - LINE / 2),
    ),
    ends: beside ? texts : texts + told,
    clear,
  };
}

/** The texts of a standing measure: a block of them, from one edge or to the other, or in the middle. */
export type Block = { top: number; bottom: number; align: "start" | "center" | "end" };

export type StandingMeasure = {
  goal: number;
  foot: number;
  head: number;
  /**
   * The middles of the names at both levels: a line apart, however close these are, and at the plot's
   * head or foot half a line past it, as the axis writes its values. `null` where the plot has no room
   * for the texts between them: then the names stand in one column with these.
   */
  names: { goal: number; end: number } | null;
  figure: Block;
  /** Where the key to the steps and what is picked stand; `null` where they go with the figure. */
  keys: Block | null;
  /** Whether the words of the figure are the short ones, in one line. */
  brief: boolean;
  /** Whether the name of what is picked has one line only. */
  tight: boolean;
};

/**
 * The heights of the texts: the figure with two lines of words, or with one, and the key with what is
 * picked, whose name takes two lines and what it brings a third. Where that is too much, it has one.
 */
const MEASURED = { figure: 66, brief: 46, narrow: 58, keys: 100, tight: 78, apart: 12 } as const;
/** What each line more of the key takes. */
const KEYED = 20;

/**
 * Where the texts of a standing measure stand: the figure at the open stretch, which it is the length
 * of, and the key under the level where it ends. Near the foot of the plot the key goes with the
 * figure; where the way to the goal is too short for them, they stand under it, or over it. Where that
 * holds them only in fewer words, they are fewer; where nothing does, all texts stand in one column,
 * the names of both levels with them. A plot of 200px or more holds it.
 */
export function standingMeasure(
  gap: Gap,
  plot: PlotScale,
  { narrow = false, figure = true, keyed = true, keyLines = 1 } = {},
): StandingMeasure {
  const { height } = plot;
  const more = (keyLines - 1) * KEYED;
  const goal = level(gap.to, plot);
  const foot = level(gap.from, plot);
  const head = level(endWith(gap, gap.total), plot);
  // Both names on their levels; pushed apart where they would stand on each other.
  let upper = Math.min(goal, foot);
  let lower = Math.max(goal, foot);
  if (lower - upper < LINE) {
    const middle = Math.min(height - LINE / 2, Math.max(LINE / 2, (goal + foot) / 2));
    [upper, lower] = [middle - LINE / 2, middle + LINE / 2];
  }
  const names = goal <= foot ? { goal: upper, end: lower } : { goal: lower, end: upper };
  const levels = { goal, foot, head };
  const [above, below] = [upper - 18, lower + 20];
  const { apart } = MEASURED;
  const tallest = !figure ? 0 : narrow ? MEASURED.narrow : MEASURED.figure;

  const find = (where: "between" | "beyond", brief: boolean, tight: boolean) => {
    const tall = brief && figure && !narrow ? MEASURED.brief : tallest;
    const keys = narrow || !keyed ? 0 : more + (tight ? MEASURED.tight : MEASURED.keys);
    const keysBelow = below + keys <= height;
    const together = tall + (keys > 0 ? apart + keys : 0);
    const need = keysBelow ? tall : together;
    const under: Block = { top: below, bottom: height, align: "start" };
    const at = (block: Block): StandingMeasure => ({
      ...levels,
      names,
      figure: block,
      keys: keysBelow && block !== under ? under : null,
      brief,
      tight,
    });
    if (where === "between") {
      if (lower - upper - 24 < need) return null;
      // In the middle of the open stretch where that holds it, else from its upper end.
      const open = keysBelow && head - goal >= tall + 2 * apart;
      return at(
        open
          ? { top: Math.max(goal, upper), bottom: head, align: "center" }
          : { top: upper + 12, bottom: lower - 12, align: "start" },
      );
    }
    if (below + together <= height) return at(under);
    return above >= need ? at({ top: 0, bottom: above, align: "end" }) : null;
  };
  const found =
    find("between", false, false) ??
    find("between", true, false) ??
    find("beyond", false, false) ??
    find("beyond", true, false) ??
    find("between", true, true) ??
    find("beyond", true, true);
  if (found) return found;
  // One column, from the goal's mark down where there is room for it.
  const texts = 2 * LINE + 2 * 6 + tallest;
  const full = narrow || !keyed ? texts : texts + apart + more + MEASURED.keys;
  const tight = full > height;
  const column = tight ? full - MEASURED.keys + MEASURED.tight : full;
  const top = Math.max(0, Math.min(goal - LINE / 2, height - column));
  return {
    ...levels,
    names: null,
    figure: { top, bottom: height, align: "start" },
    keys: null,
    brief: false,
    tight,
  };
}

// --- places, lying ----------------------------------------------------------------------------------

/**
 * The narrowest box of each width step a lying part is laid out for, in px. How many chips fit depends
 * on a width a server does not know, so all layouts are worked out and drawn as one (`tiers.ts`), of
 * which a container query shows what is in the one for the box (`shortfall-tiered` in `shortfall.css`,
 * with the same steps; a test compares the two).
 * Each is worked out for the narrowest box of its step, so what fits there always fits.
 */
export const TIERS = [152, 208, 264, 320, 392, 472, 552, 680, 860, 1080] as const;

/** The width in the middle of a step, for what only has to be about right. */
export const middleOf = (tier: number): number =>
  (TIERS[tier]! + (TIERS[tier + 1] ?? 1.2 * TIERS[tier]!)) / 2;

/** The layouts of all steps; steps that lead to the same one share it (`tiers`, for `data-tiers`). */
export function byTier<Layout>(
  layoutAt: (width: number, tier: number) => Layout,
): { tiers: string; layout: Layout }[] {
  const found: { tiers: number[]; layout: Layout; key: string }[] = [];
  TIERS.forEach((width, tier) => {
    const layout = layoutAt(width, tier);
    const key = JSON.stringify(layout);
    const last = found.at(-1);
    if (last?.key === key) last.tiers.push(tier);
    else found.push({ tiers: [tier], layout, key });
  });
  return found.map(({ tiers, layout }) => ({ tiers: tiers.join(" "), layout }));
}

/**
 * How many px more than its cut each stretch of a bar begins after its place, so that one drawn thicker
 * than its amount (`least` px, to be seen) is not covered by the next. `wide` is how wide an amount is.
 */
export function pushed(
  stretches: readonly { from: number; to: number }[],
  wide: (amount: number) => number,
  { cut, least }: { cut: number; least: number },
): number[] {
  let end = -Infinity;
  return stretches.map(({ from, to }, index) => {
    const own = wide(from);
    const start = index > 0 ? Math.max(own, end) + cut : own;
    if (to > from) end = Math.max(wide(to), start + least);
    return start - own;
  });
}

/** The room between two chips of a lying fan. */
export const APART = 8;

/** The most chips a lying fan has: more is a row nobody reads. */
const MOST = 8;

/**
 * What the chips of a lying fan stand for in a box so wide, with chips so wide, `kept` px of the row
 * left free after them.
 */
export function lyingFan(
  gap: Gap,
  steps: readonly Step[],
  picked: ReadonlySet<string>,
  width: number,
  chip: number,
  kept = 0,
): Branch[] {
  const whole = Math.max(gap.missing, gap.total);
  const room = Math.min(MOST, Math.floor((width - kept + APART) / (chip + APART)));
  return branches(steps, picked, Math.max(2, room), (5 / width) * whole);
}
