import type { useRender } from "@base-ui/react/use-render";

import { known } from "@/internal/chart/scale";
import type { Direction } from "@/internal/chart/usual";

/**
 * One part of a whole, held against all the others together: a country, a course, a machine. An
 * `OutlierPlot` and an `OutlierList` take the same ones.
 *
 * What the others' rate is and how far chance may carry a part are the caller's to say, since only
 * the caller knows what was counted. For a rate that is a share of `of` (tickets paid of tickets
 * sold), chance reaches about `z * Math.sqrt((others * (1 - others)) / of)` to either side of
 * `others`. Take `z = 1.96` (19 of 20) for a handful of parts. **Among many it lets every twentieth
 * out by luck alone: from about ten parts on take `z = 2.58` (99 of 100)**, and more for hundreds.
 * Count the part itself out of `others`, or a large one is held against itself.
 */
export type OutlierPart = {
  /** What it is: a country, a course, a machine. */
  name: string;
  /** Stays the same while the parts change; the name when left out. */
  key?: string;
  /**
   * How many its rate is counted on: visits, seats, parcels. Larger ones stand higher in the plot and
   * first in the list of those that don't differ.
   */
  of: number;
  /** Its rate, 0.31 for 31 %. Null where nobody knows it, which is no 0. */
  rate: number | null;
  /** The rate of all the others together, without this one. Null where there are none. */
  others: number | null;
  /**
   * The lowest and the highest rate chance allows a part of this size. Outside of it the part really
   * differs; **right on one of the two it is still within**. Whoever counts that as differing says so
   * with `unusual`. Whoever asks for a least distance as well makes the range that wide. Null where
   * there is too little to judge: a rate is then written, and nothing is drawn.
   */
  chance: readonly [low: number, high: number] | null;
  /**
   * Whether it really differs, where the page judges that by a rule of its own and says it in its words
   * too: the figure then names the same parts, also one right on the edge of its range. Left out,
   * `chance` tells it. The range that is drawn gives way to the verdict, so give both, and one that
   * comes from the same rule. Without effect where there is no range (`chance: null`), and where the
   * rate is the others' own, which differs to neither side.
   */
  unusual?: boolean;
  /**
   * What the distance to the others is worth, with its sign, in whatever counts for the reader
   * (`format`): seats, euros, hours. Left out, it is the distance times `of`; null where nobody
   * knows. It is shown only for a part that really differs.
   */
  worth?: number | null;
  /** Its figures are still being counted: its mark is dashed, and a word says so. */
  incomplete?: boolean;
  /** Where the part leads. */
  href?: string;
  /** A router's link in place of the `<a>` (`<Link href="…" />`). */
  render?: useRender.RenderProp;
};

/**
 * How a part stands to the others: beyond chance on one side (`more`, `less`), within what chance
 * allows, on too `few` to judge, or not known at all.
 */
export type Stand = Direction | "within" | "few" | "unknown";

/** A part, judged. */
export type Held = {
  key: string;
  part: OutlierPart;
  stand: Stand;
  /** Its rate and the others'; null where nobody knows it, or where there are no others. */
  rate: number | null;
  others: number | null;
  /** How far its rate is from the others'; null where it can't be judged. */
  gap: number | null;
  /** What chance allows, from the others' rate; null where it can't be judged. */
  low: number | null;
  high: number | null;
  /** What the distance is worth; null for a part that doesn't differ and for one nobody knows. */
  worth: number | null;
};

/** One that is held against the others at all, so it has a place in a drawing. */
export type Judged = Held & {
  stand: Direction | "within";
  rate: number;
  others: number;
  gap: number;
  low: number;
  high: number;
};
/** A part that really differs. */
export type Outside = Judged & { stand: Direction };

export const isOutside = (held: Held): held is Outside =>
  held.stand === "more" || held.stand === "less";
export const isJudged = (held: Held): held is Judged => isOutside(held) || held.stand === "within";

/**
 * What chance allows as a row draws it: it gives way to the caller's verdict, so it ends at a rate that
 * is called unusual, and reaches to one that is not.
 */
export function drawnChance({ stand, gap, low, high }: Judged): [low: number, high: number] {
  if (stand === "more") return [Math.min(low, gap), Math.min(high, gap)];
  if (stand === "less") return [Math.max(low, gap), Math.max(high, gap)];
  return [Math.min(low, gap), Math.max(high, gap)];
}

/** Two rates that differ by no more are one. */
const NONE = 1e-9;

/**
 * The parts for a drawing nothing may be measured by (`maskScale`). A range that stops at a rate of
 * nought, or at one of all, stops at a place everybody knows, and from there to the others' line would
 * be a length with a figure. So it goes on, as far as on its other side; one that stops at both goes as
 * far as the widest of those that don't.
 */
export function unstopped(rows: readonly Held[]): Held[] {
  const judged = rows.filter(isJudged);
  const isRate = judged.every(({ rate, others }) => Math.min(rate, others) >= 0);
  const isShare = isRate && judged.every(({ rate, others }) => Math.max(rate, others) <= 1);
  const arms = ({ others, low, high }: Judged) => ({
    down: isRate && Math.abs(others + low) <= NONE ? null : -low,
    up: isShare && Math.abs(others + high - 1) <= NONE ? null : high,
  });
  const widest = Math.max(
    0,
    ...judged.flatMap((held) => Object.values(arms(held)).filter((arm) => arm !== null)),
  );
  return rows.map((held) => {
    if (!isJudged(held)) return held;
    const { down, up } = arms(held);
    return { ...held, low: -(down ?? up ?? widest), high: up ?? down ?? widest };
  });
}

/** Whether a part leads somewhere. */
export const leads = ({ href, render }: OutlierPart) => href !== undefined || render !== undefined;

function hold(part: OutlierPart): Held {
  const { chance, of } = part;
  const rate = known(part.rate) ? part.rate : null;
  const others = known(part.others) ? part.others : null;
  const key = part.key ?? part.name;
  const held = { key, part, rate, others, gap: null, low: null, high: null, worth: null };
  if (rate === null) return { ...held, stand: "unknown" };
  if (others === null || !chance || !known(chance[0]) || !known(chance[1]) || !(of > 0))
    return { ...held, stand: "few" };
  const gap = rate - others;
  let stand: Judged["stand"] = rate > chance[1] ? "more" : rate < chance[0] ? "less" : "within";
  if (part.unusual !== undefined)
    stand = !part.unusual || gap === 0 ? "within" : gap > 0 ? "more" : "less";
  const worth = part.worth === undefined ? gap * of : part.worth;
  return {
    ...held,
    stand,
    gap,
    low: chance[0] - others,
    high: chance[1] - others,
    worth: stand !== "within" && known(worth) ? worth : null,
  };
}

const GROUPS = { more: 0, less: 0, within: 1, few: 2, unknown: 3 } satisfies Record<Stand, number>;

/**
 * The parts, judged and in the order they are read: those that really differ by what that is worth,
 * then those within chance, those on too few and the unknown ones, each by their size.
 */
export function ranked(data: readonly OutlierPart[]): Held[] {
  return data
    .map(hold)
    .sort(
      (a, b) =>
        GROUPS[a.stand] - GROUPS[b.stand] ||
        Math.abs(b.worth ?? 0) - Math.abs(a.worth ?? 0) ||
        b.part.of - a.part.of,
    );
}

type Kind = "outside" | "within" | "unjudged";
/** A run of rows of one kind; `head` where the kind is written over it. */
export type Section<K extends Kind = Kind> = { kind: K; rows: Held[]; head: boolean };
/** One of those that don't differ, which are what may be folded away. */
export type QuietSection = Section<"within" | "unjudged">;

export const isQuiet = (section: Section): section is QuietSection => section.kind !== "outside";

const kindOf = (held: Held): Kind =>
  isOutside(held) ? "outside" : held.stand === "within" ? "within" : "unjudged";

/** How many rows stand from the start at the least, where the caller doesn't say. */
export const MIN_ROWS = 5;

/**
 * The rows that stand from the start and those that are folded away, in sections. All that differ
 * stand, however many they are, and `least` rows in any case. One row alone is never folded away:
 * the key that names it would take as much room.
 */
export function foldOf(rows: readonly Held[], least: number) {
  const outside = rows.filter(isOutside).length;
  const wanted = Math.max(least, outside);
  const first = rows.length - wanted <= 1 ? rows.length : wanted;
  const sections = (from: number, to: number) => {
    const out: Section[] = [];
    rows.slice(from, to).forEach((held, index) => {
      const kind = kindOf(held);
      const last = out.at(-1);
      if (last?.kind === kind) last.rows.push(held);
      else {
        // One that goes on from before the fold is not named a second time.
        const before = rows[from + index - 1];
        const goesOn = index === 0 && before !== undefined && kindOf(before) === kind;
        // Where nothing differs, the sentence over them has named those within chance.
        const named = kind === "unjudged" || (kind === "within" && outside > 0);
        out.push({ kind, rows: [held], head: named && !goesOn });
      }
    });
    return out;
  };
  return {
    shown: sections(0, first),
    folded: sections(first, rows.length).filter(isQuiet),
    hidden: rows.length - first,
  };
}

/** The decimals a rate is written with: one, and more only where the rates themselves are tiny. */
export function rateDigits(rows: readonly Held[]): number {
  const rates = rows
    .flatMap(({ rate, others }) => [rate, others])
    .filter(known)
    .map(Math.abs)
    .filter((rate) => rate > 0)
    .sort((a, b) => a - b);
  const middle = rates[Math.floor(rates.length / 2)] ?? 1;
  return middle >= 0.01 ? 1 : middle >= 0.001 ? 2 : 3;
}
