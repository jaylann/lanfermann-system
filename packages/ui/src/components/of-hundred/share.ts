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
  /** The marks, by kind; empty where there is nothing to draw. */
  runs: MarkRun[];
};

/** From how many things on a mark no longer stands for each of them. */
const HUNDRED = 100;
/** The most marks one drawing takes: „1 von je 1.000“. More of them would be dust, so none stand. */
const MOST = 1000;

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
 * The marks of `value` out of `of`, and the figures the sentence says for them. There are always as
 * many marks as the sentence is out of: nine for „5 von 9“, a hundred for „35 von je 100“.
 *
 * - Up to a hundred things each is a mark, so few look like few. More are drawn as a hundred.
 * - Less than one of a hundred is never rounded up to one: it is one in so many. With undecided
 *   ones beside it, which such a drawing could not show, it stays „unter 1“ of a hundred. So does
 *   everything beside the figure: it keeps a mark, which is a `trace`.
 * - None and all of so many are said and drawn as they are: there is nothing to scale. While some
 *   have not decided, it is still a share of them.
 */
export function shareOf({
  value,
  of,
  parts = [],
  open = 0,
}: {
  value: number;
  of: number;
  /** What `value` is made of, two at most. Left out where they do not add up to it. */
  parts?: readonly number[];
  open?: number;
}): Share {
  const whole = things(of);
  const lit = Math.min(things(value), whole);
  const undecided = Math.min(things(open), whole - lit);
  const rest = whole - lit - undecided;
  const said = {
    figure: things(value),
    whole,
    rate: false,
    rare: false,
    under: false,
    divided: false,
  };
  if (whole === 0) return { ...said, runs: [] };

  const little = lit > 0 && lit / whole < 1 / HUNDRED;
  if (little && undecided === 0) {
    const many = lit === 1 ? whole : oneIn(lit, whole);
    return {
      ...said,
      figure: 1,
      whole: many,
      rate: lit > 1,
      rare: true,
      runs:
        many > MOST
          ? []
          : [
              { kind: "lit", count: 1 },
              { kind: "rest", count: many - 1 },
            ],
    };
  }

  const settled = undecided === 0 && (lit === 0 || rest === 0);
  const rate = whole > HUNDRED && !settled;
  if (!rate && whole > MOST) return { ...said, runs: [] };
  const [marks = 0, openMarks = 0, restMarks = 0] = apportion(
    [lit, undecided, rest],
    rate ? HUNDRED : whole,
  );
  const kinds = parts.slice(0, 2).map(things);
  const several = kinds.filter((part) => part > 0).length;
  const divided =
    several > 0 && several <= marks && kinds.reduce((all, part) => all + part, 0) === lit;
  const [first = 0, second = 0] = divided ? apportion(kinds, marks) : [marks];
  const [firstAmount = 0, secondAmount = 0] = divided ? kinds : [lit];
  const run = (kind: MarkKind, count: number, amount: number): MarkRun[] => {
    if (count === 0) return [];
    return rate && amount / whole < 1 / HUNDRED
      ? [{ kind, count, trace: true }]
      : [{ kind, count }];
  };
  const runs = [
    ...run("lit", first, firstAmount),
    ...run("later", second, secondAmount),
    ...run("open", openMarks, undecided),
    ...run("rest", restMarks, rest),
  ];
  return rate
    ? { ...said, figure: marks, whole: HUNDRED, rate, under: little, divided, runs }
    : { ...said, divided, runs };
}
