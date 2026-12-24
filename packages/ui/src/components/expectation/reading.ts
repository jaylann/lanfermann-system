import { dayKey, daysBetween } from "@/internal/chart/cells";
import { known } from "@/internal/chart/scale";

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
   * root of the days still missing. Null where nobody can say: then there is no ground and no verdict,
   * only what is expected and what was measured.
   */
  chance: number | null;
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
  /** How far chance reaches on its evening. */
  edge: number;
  /** Over, but nobody counted it. */
  missing: boolean;
};

export type Now = { n: number; change: number; edge: number; standing: Standing };

/** Everything the drawings and the words are made from. */
export type Reading = {
  /** 1 where more is expected, -1 where less is: `change * up` is the figure's own. */
  up: 1 | -1;
  /** The expected change without its sign. */
  size: number;
  days: readonly Day[];
  /** Whether anybody can say how far chance reaches. Without that it is taken to explain everything. */
  isKnown: boolean;
  /** How many days were counted by an evening, the ones ahead taken as counted. */
  countedBy: (n: number) => number;
  counted: number;
  /** The first day on whose evening the expected change is more than chance; null if none is. */
  tells: number | null;
  /** How many days that takes, however long it runs. */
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

export const standingOf = (change: number, edge: number): Standing =>
  Math.abs(change) <= edge ? "within" : change > 0 ? "with" : "against";

/**
 * Everything there is to read off an expectation.
 *
 * Chance moves a total of so many days by the root of their number, so as a change it narrows with
 * that root: after a quarter of the days it reaches twice as far as in the end. A day nobody counted
 * narrows nothing. The expected change can be told from chance once chance reaches less far than it.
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
  const isKnown = known(data.chance);
  const chance = isKnown ? Math.abs(data.chance!) : Infinity;

  const totals = [0];
  for (let index = 0; index < count; index++)
    totals.push(totals[index]! + (blank || index >= given.length || known(given[index]) ? 1 : 0));
  const countedBy = (n: number) => totals[Math.min(count, Math.max(0, n))]!;
  const edgeAt = (n: number) => (chance === 0 ? 0 : chance * Math.sqrt(count / countedBy(n)));

  const days = Array.from({ length: count }, (_, index): Day => {
    const change = given[index];
    return {
      n: index + 1,
      // `+ 0` for a change of none, which would be -0 where less is expected.
      change: known(change) ? change * up + 0 : null,
      edge: edgeAt(index + 1),
      missing: index < given.length && !known(change),
    };
  });
  const counted = days.filter((day): day is Day & { change: number } => day.change !== null);
  const newest = counted.at(-1);
  const now = newest
    ? {
        n: newest.n,
        change: newest.change,
        edge: newest.edge,
        standing: standingOf(newest.change, newest.edge),
      }
    : null;
  const stage = given.length === count ? "done" : now ? "running" : "planned";

  let since: number | null = null;
  for (const { n, change, edge } of counted.toReversed()) {
    if (!now || now.standing === "within" || standingOf(change, edge) !== now.standing) break;
    since = n;
  }

  const outcomeOf = ({ change, edge, standing }: Now): ExpectationOutcome => {
    if (standing !== "within") return standing === "with" ? "came" : "opposite";
    return change + edge < size ? "missed" : "untold";
  };
  const missing = days.filter((day) => day.missing).length;
  const tells = days.find((day) => !day.missing && day.edge < size)?.n ?? null;
  return {
    ...{ up, size, days, isKnown, countedBy, stage, blank, missing, now, since, tells },
    counted: countedBy(count),
    // As many counted days as chance takes, and the ones nobody counted on top.
    needs:
      tells ??
      (size > 0 ? Math.floor(count * (chance / size) ** 2) + 1 + (blank ? 0 : missing) : Infinity),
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
   * (`against`), or `within` it. Null where there is nothing to hold against each other.
   */
  standing: Standing | null;
  /** From which day on the expected change could be told from chance; null if none of its days is. */
  tells: string | null;
  /** How many days that takes, however long it runs; `Infinity` where no number of days is enough. */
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
  const { stage, now, up, isKnown, tells, needs, since, outcome } = readingOf(data);
  return {
    ...{ stage, needs, outcome },
    day: now?.n ?? 0,
    change: now ? now.change * up + 0 : null,
    standing: now && isKnown ? now.standing : null,
    tells: isoOf(data.from, tells),
    since: isoOf(data.from, since),
  };
}
