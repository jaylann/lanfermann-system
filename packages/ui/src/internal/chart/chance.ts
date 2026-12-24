/**
 * What chance allows: how far a share may lie from the usual one without meaning anything, for the
 * number of cases it was counted on. Few cases swing far, many hardly at all, so every stretch of a
 * course has a room of its own. Where the usual was counted as well it swings too, and the room is
 * the wider: a share lies in it just where a test of the two against each other finds nothing.
 *
 * Pure and server-safe.
 */

/** A stretch as counted: `part` of `whole`. Null where nobody knows, which is no 0. */
export type Counted = { part: number | null; whole: number | null };

/** A room around the usual share, from its lowest to its highest. */
export type Room = { low: number; high: number };

/** How a stretch compares with the usual, given what chance allows. */
export type Verdict =
  /** Further from the usual than chance explains. */
  | "above"
  | "below"
  /** Within what chance allows. */
  | "within"
  /** Counted on too few to say anything: chance would allow almost any share. */
  | "few"
  /** Not known. */
  | "unknown";

/** How many of a hundred stretches that are as usual lie in their room. */
export type Confidence = 0.9 | 0.95 | 0.99;

/** What else is known of a usual that shares are held against. */
export type Against = {
  /** How many it was counted on itself; Infinity, as it is left out, where it is exact. */
  on?: number;
};

/** The standard deviations each of them reaches to either side. */
const REACH: Record<Confidence, number> = { 0.9: 1.645, 0.95: 1.96, 0.99: 2.576 };

/** Fewer than this many expected cases, of those that did or of those that did not, say nothing. */
const LEAST_EXPECTED = 4;

/**
 * How likely at least `seen` cases are where so few are expected of `tries`: summed up exactly, as
 * the room below is too narrow by then. `rare` is how often one occurs.
 */
function atLeast(seen: number, tries: number, rare: number): number {
  let [one, fewer] = [(1 - rare) ** tries, 0];
  // More than fifty where fewer than four are expected: never.
  for (let cases = 0; cases < Math.min(seen, 50); cases++) {
    fewer += one;
    one *= ((tries - cases) / (cases + 1)) * (rare / (1 - rare));
  }
  return 1 - fewer;
}

/**
 * The room around `usual` for a share counted on `whole` cases. On the angle scale (arcsine of the
 * root), where a share swings alike wherever it lies: near 0 the room is lopsided, as it should be,
 * and it never leaves 0 to 1.
 *
 * A usual that was counted itself (`on`) swings as well. The two add up (1/`whole` and 1/`on`), which is
 * the test of two shares against each other.
 */
export function roomOf(
  usual: number,
  whole: number,
  confidence: Confidence = 0.95,
  { on = Infinity }: Against = {},
): Room {
  if (!(whole > 0)) return { low: 0, high: 1 };
  const angle = Math.asin(Math.sqrt(Math.min(1, Math.max(0, usual))));
  // Two counts held against each other swing as a single one of this many would.
  const as = whole / (1 + whole / on);
  const swing = REACH[confidence] / (2 * Math.sqrt(as));
  const at = (turn: number) => Math.sin(Math.min(Math.PI / 2, Math.max(0, turn))) ** 2;
  return { low: at(angle - swing), high: at(angle + swing) };
}

/** The share all of them make together: the usual of a course that names no other. */
export function usualOf(counted: readonly Counted[]): number | null {
  let [part, whole] = [0, 0];
  for (const one of counted) {
    if (one.part === null || one.whole === null) continue;
    part += one.part;
    whole += one.whole;
  }
  return whole > 0 ? part / whole : null;
}

/** On which side of a room a share lies; one on its edge is in it. */
export const sideOf = (share: number, { low, high }: Room) =>
  share > high ? "above" : share < low ? "below" : "within";

/** Whether a stretch differs from the usual by more than chance allows (`roomOf`). */
export function verdictOf(
  { part, whole }: Counted,
  usual: number,
  confidence: Confidence = 0.95,
  { on = Infinity }: Against = {},
): Verdict {
  if (part === null || whole === null) return "unknown";
  if (whole <= 0) return "few";
  const side = sideOf(part / whole, roomOf(usual, whole, confidence, { on }));
  // What to expect if the two were alike: of an exact usual its share, else that of both together.
  const alike = on === Infinity ? usual : (part + usual * on) / (whole + on);
  const rarer = Math.min(alike, 1 - alike);
  // Of the two, the one counted on fewer says whether there are enough.
  const fewer = Math.min(whole, on);
  // Where the usual is none or all of them there is no rarer kind to wait for.
  if (rarer === 0 || fewer * rarer >= LEAST_EXPECTED) return side;
  // Fifty where one was expected are no few: what chance cannot bring about is said all the same.
  const exact = on === Infinity;
  const [rare, own] = [alike < 0.5, whole <= on];
  const casesOf = (did: number, all: number) => (rare ? did : all - did);
  const mine = casesOf(part, whole);
  const theirs = exact ? 0 : casesOf(usual * on, on);
  const seen = own ? mine : theirs;
  const far = side === (rare === own ? "above" : "below");
  if (!far || seen < LEAST_EXPECTED) return "few";
  const luck = exact
    ? atLeast(seen, whole, rarer)
    : // Were they alike, a case of either would fall to the smaller as often as that is large.
      atLeast(seen, mine + theirs, fewer / (whole + on));
  return luck < (1 - confidence) / 2 ? side : "few";
}
