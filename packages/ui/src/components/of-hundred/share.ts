// How a share is counted out in marks: numbers only, nothing drawn.

/** The kinds of mark, in the order they stand. */
export type MarkKind = "lit" | "later" | "open" | "rest";
export type MarkRun = {
  kind: MarkKind;
  count: number;
  /** Whether the run is a single mark for less than the one it stands for. */
  trace?: boolean;
};

export type Share = {
  /** The figure the sentence begins with, and what it is out of. */
  figure: number;
  whole: number;
  /** Whether the two stand for a rate („35 von je 100“) and not for the things themselves. */
  rate: boolean;
  /** Whether it is less than one of a hundred, told as one in so many. */
  rare: boolean;
  /** Whether it is less than that one, and stays so („unter 1 von je 100“). */
  under: boolean;
  /** Whether the marks that count are told apart by their part. One mark is not divided. */
  divided: boolean;
  /** The marks, by kind; empty where there is nothing at all. */
  runs: MarkRun[];
};

/** From how many things on a mark no longer stands for each of them. */
const HUNDRED = 100;
/** The most marks one drawing takes: „1 von je 1.000“. More of them would be dust, so none stand. */
const MOST = 1000;

/** How many marks some runs hold. */
export const countOf = (runs: readonly MarkRun[]) => runs.reduce((all, run) => all + run.count, 0);

/** Whether marks are drawn. Of too many, what they are made of is told in words alone. */
export const hasPicture = (runs: readonly MarkRun[]) => {
  const count = countOf(runs);
  return count > 0 && count <= MOST;
};

/**
 * Whole numbers that add up to `total` and stand as close to `amounts` as whole numbers come (the
 * largest remainder first). What there is any of gets one at least, taken from the largest: so
 * nothing is lost by rounding, and nothing is full while something else is there.
 */
export function apportion(amounts: readonly number[], total: number): number[] {
  const sum = amounts.reduce((all, amount) => all + amount, 0);
  if (sum <= 0) return amounts.map(() => 0);
  const exact = amounts.map((amount) => (amount / sum) * total);
  const counts = exact.map((share) => (share > 0 ? Math.max(1, Math.floor(share)) : 0));
  const largest = (sizes: readonly number[]) => sizes.indexOf(Math.max(...sizes));
  let missing = total - counts.reduce((all, count) => all + count, 0);
  for (; missing > 0; missing -= 1) {
    const at = largest(exact.map((share, index) => share - (counts[index] ?? 0)));
    counts[at] = (counts[at] ?? 0) + 1;
  }
  for (; missing < 0; missing += 1) {
    const at = largest(counts);
    counts[at] = (counts[at] ?? 0) - 1;
  }
  return counts;
}

/** One in how many, in two digits, as people say it: 483 is „1 von je 480“. */
function oneIn(value: number, of: number): number {
  const exact = of / value;
  const step = 10 ** (Math.floor(Math.log10(exact)) - 1);
  return Math.round(exact / step) * step;
}

/** An amount of things: whole, and never below nought. */
export const things = (amount: number) =>
  Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;

/**
 * The marks of `value` out of `of`, and the figures the sentence says for them. There are as many
 * marks as the sentence is out of: nine for „5 von 9“, a hundred for „35 von je 100“.
 *
 * - Up to a hundred things each is a mark, so few look like few. More are drawn as a hundred.
 * - Less than one of a hundred is never rounded up to one: it is one in so many. With undecided
 *   ones beside it, which such a drawing could not show, it stays „unter 1“ of a hundred. So does
 *   everything beside the figure: it keeps a mark, which is a `trace`.
 * - None and all of so many are said and drawn as they are: there is nothing to scale. While some
 *   have not decided, it is still a share of them.
 * - More than all of them („386 von 340“) is no share: which of the whole are among them, nobody can
 *   tell. So each mark is one of the `value`, as many as there are and all full, and its parts are
 *   still true of them.
 */
export function shareOf({
  value,
  of,
  parts = [0, 0],
  open = 0,
}: {
  value: number;
  of: number;
  /** What `value` is made of. Not told where they do not add up to it. */
  parts?: readonly [number, number];
  open?: number;
}): Share {
  const whole = things(of);
  const lit = things(value);
  /** Everything there is a mark for. */
  const all = Math.max(whole, lit);
  const undecided = Math.min(things(open), all - lit);
  const rest = all - lit - undecided;
  const said = {
    figure: lit,
    whole,
    rate: false,
    rare: false,
    under: false,
    divided: false,
  };
  const tiny = (amount: number) => amount > 0 && amount / whole < 1 / HUNDRED;
  const little = tiny(lit);
  if (little && undecided === 0) {
    const many = lit === 1 ? whole : oneIn(lit, whole);
    return {
      ...said,
      figure: 1,
      whole: many,
      rate: lit > 1,
      rare: true,
      runs: [
        { kind: "lit", count: 1 },
        { kind: "rest", count: many - 1 },
      ],
    };
  }

  const settled = undecided === 0 && (lit === 0 || rest === 0);
  const rate = whole > HUNDRED && !settled;
  const [marks = 0, openMarks = 0, restMarks = 0] = apportion(
    [lit, undecided, rest],
    rate ? HUNDRED : all,
  );
  const [one, other] = [things(parts[0]), things(parts[1])];
  const several = Number(one > 0) + Number(other > 0);
  const divided = several > 0 && several <= marks && one + other === lit;
  const amounts = divided ? [one, other] : [lit, 0];
  const [first = 0, second = 0] = apportion(amounts, marks);
  const run = (kind: MarkKind, count: number, amount = 0): MarkRun[] => {
    if (count === 0) return [];
    return [rate && tiny(amount) ? { kind, count, trace: true } : { kind, count }];
  };
  const runs = [
    ...run("lit", first, amounts[0]),
    ...run("later", second, amounts[1]),
    ...run("open", openMarks, undecided),
    ...run("rest", restMarks, rest),
  ];
  return rate
    ? { ...said, figure: marks, whole: HUNDRED, rate, under: little, divided, runs }
    : { ...said, divided, runs };
}
