import type { IconSvgElement } from "@/components/icon/icon";
import { known } from "@/internal/chart/scale";
import type { Direction } from "@/internal/chart/usual";
import type { TimeValue } from "@/lib/format";

/** The lowest and the highest value that may be luck alone. What lies on either end still may. */
export type TrackRecordChance = readonly [low: number, high: number];

/** One try: a session, a repair, a mailing. */
export type TrackRecordTry = {
  /** What it was, so that a reader knows it again: „Möbelwerk Harms“. */
  name: string;
  /** Stays the same while the tries change, and no other of the figure has it; its place when left out. */
  key?: string;
  /** The day it was made or began. */
  date?: TimeValue;
  /**
   * What it brought against what is usual, with its sign: 12 more is 12, 12 fewer is −12. Null where
   * nobody knows it, which is no 0.
   */
  value: number | null;
  /**
   * It is still being counted: its mark is dashed, stands where it has got to, and it is not judged.
   */
  incomplete?: boolean;
  /**
   * Only where it is not the figure's own `chance`. A range where another was usual at that time: the
   * try is then judged by it, and one that worked may stand in a gap of the ground. Null where there is too
   * little to judge it by: its mark is a ring.
   */
  chance?: TrackRecordChance | null;
};

/** One kind of thing that was tried several times: a letter, a new bearing, a voucher. */
export type TrackRecordKind = {
  name: string;
  /** Stays the same while the kinds change; the name when left out, which no other kind has then. */
  key?: string;
  icon?: IconSvgElement;
  /** In any order. */
  tries: readonly TrackRecordTry[];
  /**
   * What all of it came to, with its sign: it stands under the count, written as the tries are, and is
   * hidden with them. The caller's to say, since values of tries don't always add up. Null where nobody
   * knows it, which is no 0.
   */
  sum?: number | null;
  /**
   * It stands under all others, whatever its tries say: for what is no kind of its own („Alles
   * andere“).
   */
  last?: boolean;
};

/** What came of a try. `worked` and `worse` lie beyond chance, on the good and on the bad side. */
export type Outcome = "worked" | "chance" | "worse" | "few" | "open" | "unknown";

/** A try and what came of it. */
export type Told = { key: string; tried: TrackRecordTry; outcome: Outcome };

/** A kind and what can be said about it. */
export type JudgedKind = {
  key: string;
  kind: TrackRecordKind;
  tries: readonly Told[];
  /** How many worked, of how many that could be judged. */
  worked: number;
  judged: number;
  /** Tried often enough for that share to say anything. */
  sure: boolean;
};

export type JudgeOptions = {
  chance: TrackRecordChance;
  better: Direction;
  minTries: number;
};

/** A range from its lower end to its higher one, whichever was given first. */
export const inRange = ([one, other]: TrackRecordChance): TrackRecordChance =>
  one > other ? [other, one] : [one, other];

/** What came of one try; a value on the edge of what chance allows is still chance. */
export function outcomeOf(
  { value, incomplete, chance: own }: TrackRecordTry,
  { chance, better }: Pick<JudgeOptions, "chance" | "better">,
): Outcome {
  if (incomplete) return "open";
  if (!known(value)) return "unknown";
  const range = own === undefined ? chance : own;
  if (range === null || !known(range[0]) || !known(range[1])) return "few";
  const [low, high] = inRange(range);
  if (value > high) return better === "more" ? "worked" : "worse";
  if (value < low) return better === "less" ? "worked" : "worse";
  return "chance";
}

const JUDGED: ReadonlySet<Outcome> = new Set<Outcome>(["worked", "chance", "worse"]);
/** Whether a try counts for or against its kind. */
export const isJudged = ({ outcome }: Told) => JUDGED.has(outcome);

/** A try with a value, and with it a place on the axis. */
export type Placed = Omit<Told, "tried" | "outcome"> & {
  tried: TrackRecordTry & { value: number };
  outcome: Exclude<Outcome, "unknown">;
};
export const placed = (one: Told): one is Placed => known(one.tried.value);

/** How many of a kind's tries came to this. */
export const countOf = ({ tries }: JudgedKind, outcome: Outcome) =>
  tries.filter((one) => one.outcome === outcome).length;

/**
 * Between which two shares `k` of `n` really lies, four times out of five (Wilson's interval): 2 of 2
 * may be luck, 9 of 12 hardly.
 */
export function likelyShare(k: number, n: number): [low: number, high: number] {
  if (n === 0) return [0, 1];
  const z = 1.28;
  const share = k / n;
  const middle = share + (z * z) / (2 * n);
  const half = z * Math.sqrt((share * (1 - share)) / n + (z * z) / (4 * n * n));
  const whole = 1 + (z * z) / n;
  // Exact at both ends, where a rounding error would decide between two that never worked.
  return [k === 0 ? 0 : (middle - half) / whole, k === n ? 1 : (middle + half) / whole];
}

/**
 * The kinds, judged and in the order of how sure one can be that they work: by the lowest share that
 * is still likely, so 11 of 13 stands before 3 of 3, and of two that never worked the one tried more
 * often is last. Those with fewer than `minTries` tries that could be judged follow, in the
 * same order: one try says nothing about its kind. Those of which nothing was judged are last, and
 * under them what is no kind of its own (`last`).
 */
export function judge(data: readonly TrackRecordKind[], options: JudgeOptions): JudgedKind[] {
  return data
    .map((kind): JudgedKind => {
      const key = kind.key ?? kind.name;
      const tries = kind.tries.map((tried, index): Told => ({
        key: tried.key ?? `${key}/${index}`,
        tried,
        outcome: outcomeOf(tried, options),
      }));
      const judged = tries.filter(isJudged).length;
      return {
        key,
        kind,
        tries,
        worked: tries.filter(({ outcome }) => outcome === "worked").length,
        judged,
        sure: judged > 0 && judged >= options.minTries,
      };
    })
    .sort((a, b) => {
      const [one, other] = [a, b].map(({ kind }) => Number(kind.last ?? false));
      if (one !== other) return one! - other!;
      if (a.sure !== b.sure) return a.sure ? -1 : 1;
      if (a.judged === 0 || b.judged === 0)
        return b.judged - a.judged || Number(b.tries.some(placed)) - Number(a.tries.some(placed));
      const [first, second] = [likelyShare(a.worked, a.judged), likelyShare(b.worked, b.judged)];
      return second[0] - first[0] || second[1] - first[1];
    });
}
