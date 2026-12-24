import { dayKey, daysBetween } from "@/internal/chart/cells";
import { known } from "@/internal/chart/scale";

/** So far chance reaches after all days, or on the evening of each of them, the first day first. */
export type ChanceRange = number | readonly (number | null)[];

/** What an expectation is, and how its days went (`Expectation`, `ExpectationRow`, `readExpectation`). */
export type ExpectationData = {
  /** Its first day, as an ISO date: `2026-11-09`. */
  from: string;
  /** How many days it runs. */
  days: number;
  /**
   * The change that is expected against before, a share with its sign: 0.12 for „+12 %“, -0.15 where
   * less is hoped for. Any other unit works as well (`format`), as long as all of them are in it.
   */
  expected: number;
  /**
   * How far chance alone moves the figure after all of its days, to either side, in the unit of
   * `expected`: 0.089 where a change of less than 8,9 % says nothing even then. It is worked out from
   * how much the figure swung before, and it is wider on every day before the last: so far as the
   * root of the days still missing.
   *
   * That holds where the days are free of each other. Of a figure that wanders, each day hanging on the
   * one before as a place in a ranking does, more days make less surer: give a list then, how far
   * chance moves the change so far on the evening of each day, the first day first. A day the list
   * leaves out has the range of the one before.
   *
   * Null where nobody can say: then there is no ground and no verdict, only what is expected and what
   * was measured. Where somebody can say how far it reaches at least, `{ atLeast: 0.06 }` (or a list)
   * draws that much of the ground. A change inside it is chance; of one outside nobody can say.
   */
  chance: ChanceRange | { atLeast: ChanceRange } | null;
  /**
   * The first day on whose evening a change is judged, 1 the first: 7 where nothing is to be said before a
   * whole week. Until then it has no colour and no verdict, and the day it could be told is no
   * earlier. The last day is always judged. Left out, every day is.
   */
  judgedFrom?: number;
  /**
   * The change so far on the evening of each day, the first day first: what all days until then make
   * together against before, not that day alone. Null for a day nobody counted, which is never drawn
   * as nought; a day whose count is still to come is left out. Empty before it begins.
   */
  measured?: readonly (number | null)[];
};

/** Where a change stands against chance. */
export type Standing =
  /** Beyond it, the way that was expected. */
  | "with"
  /** Beyond it, the other way. */
  | "against"
  /** No more than chance. */
  | "within";

/** What came out once all days are over. */
export type ExpectationOutcome =
  /** It came: the change is beyond chance, the way that was expected. */
  | "came"
  /** Beyond chance, but the other way. */
  | "opposite"
  /** Chance explains what came, but not how far that is from what was expected. */
  | "missed"
  /** Nobody can say: as before and as expected are both still possible. */
  | "untold";

/** A day of the calendar as the plot takes it: changes point up the way that was expected. */
export type Day = {
  n: number;
  /** The change so far in the direction that was expected; null where there is none. */
  change: number | null;
  /** How far chance reaches on its evening, or how far at least. */
  edge: number;
  /** How its change stands against that; null where it has none, and where nobody judges it. */
  standing: Standing | null;
  /** Over, but nobody counted it. */
  missing: boolean;
};

export type Now = { n: number; change: number; edge: number; standing: Standing | null };

/** Everything the drawings and the words are made from. */
export type Reading = {
  /** 1 where more is expected, -1 where less is: `change * up` is the figure's own. */
  up: 1 | -1;
  /** The expected change without its sign. */
  size: number;
  days: readonly Day[];
  /** Whether anybody can say how far chance reaches. Without that it is taken to explain everything. */
  isKnown: boolean;
  /** Only how far it reaches at least is known. */
  isLeast: boolean;
  /** It narrows by the root of the days, and is not given for each. */
  byRoot: boolean;
  /** The first day that is judged. */
  judgedFrom: number;
  /** How many days were counted by an evening, the ones ahead taken as counted. */
  countedBy: (n: number) => number;
  counted: number;
  /** The first day from whose evening on the expected change is more than chance; null if none is. */
  tells: number | null;
  /** How many days that takes, however long it runs; endless as well where nobody can say. */
  needs: number;
  stage: "planned" | "running" | "done";
  /** Its days are over and nobody counted any of them. */
  blank: boolean;
  /** How many days nobody counted. */
  missing: number;
  /** The last day that was counted. */
  now: Now | null;
  /** Since which day the change has been beyond chance without a break; null while it is not. */
  since: number | null;
  outcome: ExpectationOutcome | null;
  /**
   * How a change that came compares with the expected one: beyond chance, or about the same. Null where
   * it is neither, as two figures may lie far apart and still by no more than chance.
   */
  compared: "more" | "less" | "alike" | null;
};

/** So far a change may lie from the expected one, as a share of it, to be called about as much. */
const ALIKE = 1 / 3;

const comparedOf = ({ change, edge }: Now, size: number): Reading["compared"] => {
  const off = change - size;
  if (Math.abs(off) > edge) return off > 0 ? "more" : "less";
  return Math.abs(off) <= ALIKE * size ? "alike" : null;
};

const standingOf = (change: number, edge: number): Standing =>
  Math.abs(change) <= edge ? "within" : change > 0 ? "with" : "against";

/**
 * A range for each of `count` days, from a list that may leave some out: they have that of the day
 * before, and the first ones that of the first one named. Null where the list names none.
 */
function rangesOf(list: readonly (number | null)[], count: number): number[] | null {
  const first = list.find(known);
  if (!known(first)) return null;
  let last = Math.abs(first);
  return Array.from({ length: count }, (_, index) => {
    const own = list[index];
    if (known(own)) last = Math.abs(own);
    return last;
  });
}

/** How far chance reaches by an evening, as it is given; null where nobody can say. */
function chanceOf(
  { chance }: Pick<ExpectationData, "chance">,
  count: number,
): { isLeast: boolean; whole: number | null; daily: number[] | null } | null {
  const isLeast = typeof chance === "object" && chance !== null && "atLeast" in chance;
  const range = isLeast ? chance.atLeast : chance;
  if (typeof range === "object" && range !== null) {
    const daily = rangesOf(range, count);
    return daily && { isLeast, daily, whole: null };
  }
  return known(range) ? { isLeast, whole: Math.abs(range), daily: null } : null;
}

/**
 * Everything there is to read off an expectation.
 *
 * Chance moves a total of so many days by the root of their number, so as a change it narrows with
 * that root: after a quarter of the days it reaches twice as far as in the end. A day nobody counted
 * narrows nothing. The expected change can be told from chance once chance reaches less far than it,
 * and does so to the end: chance that is given for each day may widen again.
 */
export function readingOf(data: ExpectationData): Reading {
  const count = Math.max(1, Math.floor(known(data.days) ? data.days : 1));
  const given = (data.measured ?? []).slice(0, count);
  // Over, and nobody counted one day of it: there is nothing to draw but what was expected, along
  // all of its days.
  const blank = given.length === count && !given.some(known);
  const expected = known(data.expected) ? data.expected : 0;
  const up = expected < 0 ? -1 : 1;
  const size = Math.abs(expected);
  const range = chanceOf(data, count);
  const isLeast = range?.isLeast === true;
  const isKnown = range !== null && !isLeast;
  const chance = range?.whole ?? Infinity;
  const judgedFrom = Math.min(count, Math.max(1, Math.ceil(data.judgedFrom ?? 1) || 1));

  const totals = [0];
  for (let index = 0; index < count; index++)
    totals.push(totals[index]! + (blank || index >= given.length || known(given[index]) ? 1 : 0));
  const countedBy = (n: number) => totals[Math.min(count, Math.max(0, n))]!;
  const edgeAt = (n: number) =>
    range?.daily?.[n - 1] ?? (chance === 0 ? 0 : chance * Math.sqrt(count / countedBy(n)));
  /** Outside of what chance does at least it may still be chance. */
  const judge = (n: number, change: number, edge: number): Standing | null => {
    if (!range || n < judgedFrom) return null;
    const standing = standingOf(change, edge);
    return isLeast && standing !== "within" ? null : standing;
  };

  const days = Array.from({ length: count }, (_, index): Day => {
    const own = given[index];
    const [n, edge] = [index + 1, edgeAt(index + 1)];
    // `+ 0` for a change of none, which would be -0 where less is expected.
    const change = known(own) ? own * up + 0 : null;
    return {
      ...{ n, change, edge, missing: index < given.length && change === null },
      standing: change === null ? null : judge(n, change, edge),
    };
  });
  const counted = days.filter((day): day is Day & { change: number } => day.change !== null);
  const newest = counted.at(-1);
  const now = newest
    ? {
        n: newest.n,
        change: newest.change,
        edge: newest.edge,
        standing: newest.standing,
      }
    : null;
  const stage = given.length === count ? "done" : now ? "running" : "planned";

  let since: number | null = null;
  for (const { n, standing } of counted.toReversed()) {
    if (standing === null || standing === "within" || standing !== now?.standing) break;
    since = n;
  }

  const outcomeOf = ({ change, edge, standing }: Now): ExpectationOutcome => {
    if (standing === null) return "untold";
    if (standing !== "within") return standing === "with" ? "came" : "opposite";
    return change + edge < size ? "missed" : "untold";
  };
  const missing = days.filter((day) => day.missing).length;
  let tells: number | null = null;
  for (const { n, edge, missing } of isKnown ? days.toReversed() : []) {
    if (missing) continue;
    if (n < judgedFrom || edge >= size) break;
    tells = n;
  }
  return {
    ...{ up, size, days, isKnown, isLeast, judgedFrom, countedBy, stage, blank, missing },
    ...{ now, since, tells, byRoot: range?.daily === null },
    counted: countedBy(count),
    // As many counted days as chance takes, and the ones nobody counted on top. How it goes on after
    // the days it is given for, or where only the least of it is known, nobody can say.
    needs:
      tells ??
      (size > 0 && isKnown
        ? Math.max(judgedFrom, Math.floor(count * (chance / size) ** 2) + 1 + (blank ? 0 : missing))
        : Infinity),
    outcome: stage === "done" && now && isKnown && size > 0 ? outcomeOf(now) : null,
    compared: now?.standing === "with" ? comparedOf(now, size) : null,
  };
}

const DAY = 86_400_000;

/** The day of the calendar the `n`th day is, as its midnight in UTC. */
export const timeOf = (from: string, n: number): number =>
  Date.parse(`${from.slice(0, 10)}T00:00:00Z`) + (n - 1) * DAY;

/** Which of its days an ISO date is, 1 the first; below it or past the last one outside of them. */
export const dayOf = (from: string, date: string): number =>
  daysBetween(timeOf(from, 1), timeOf(date, 1)) + 1;

const isoOf = (from: string, n: number | null): string | null => {
  const time = n === null ? NaN : timeOf(from, n);
  return known(time) ? dayKey(time) : null;
};

/** How an expectation stands, for a page that sorts, groups or counts several (`readExpectation`). */
export type ExpectationReading = {
  /** Nothing counted yet, days still to come, or all of them over, counted or not. */
  stage: "planned" | "running" | "done";
  /** The last day that was counted, 1 the first; 0 where none was. */
  day: number;
  /** The change by then. */
  change: number | null;
  /**
   * How that stands against chance: beyond it the way that was expected (`with`) or the other way
   * (`against`), or `within` it. Null where there is nothing to hold against each other, and before the
   * first day that is judged.
   */
  standing: Standing | null;
  /** From which day on the expected change could be told from chance; null if none of its days is. */
  tells: string | null;
  /**
   * How many days that takes, however long it runs; `Infinity` where no number of days is enough, and
   * where nobody can say: chance is given for each day, and none of them is enough.
   */
  needs: number;
  /** Since which day the measured change has been beyond chance. */
  since: string | null;
  /**
   * What came out, once its days are over; null before, where nobody counted any of them, where nobody
   * can say how far chance reaches, and where no change was expected.
   */
  outcome: ExpectationOutcome | null;
};

/**
 * How an expectation stands, worked out as `Expectation` draws it: what a page needs to sort its
 * list by the day that is next, to put those that are over in a group of their own, or to count how
 * many came. Plain figures and ISO dates; the words are the components'.
 */
export function readExpectation(data: ExpectationData): ExpectationReading {
  const { stage, now, up, tells, needs, since, outcome } = readingOf(data);
  return {
    ...{ stage, needs, outcome },
    day: now?.n ?? 0,
    change: now ? now.change * up + 0 : null,
    standing: now?.standing ?? null,
    tells: isoOf(data.from, tells),
    since: isoOf(data.from, since),
  };
}
