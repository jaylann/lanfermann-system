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
  /**
   * Only the rate is known, and `on` about how many. It swings as if they had been counted; only the
   * cases among them are then no whole number, and where few are counted out it is the nearest one.
   */
  about?: boolean;
  /**
   * Whether what is counted is a share, each case one of the whole. `false` where one of the whole can
   * bring several, or none is needed: such counts swing further, since nothing ends at the whole.
   */
  share?: boolean;
};

/** The standard deviations each of them reaches to either side. */
const REACH: Record<Confidence, number> = { 0.9: 1.645, 0.95: 1.96, 0.99: 2.576 };

/** Fewer than this many expected cases, of those that did or of those that did not, say nothing. */
const LEAST_EXPECTED = 4;

/** How likely it is that there are none, and how much more likely one more is than so many. */
type Luck = { none: number; next: (cases: number) => number };

/** Cases that come without tries, as many as `expected` in the middle. */
const coming = (expected: number): Luck => ({
  none: Math.exp(-expected),
  next: (cases) => expected / (cases + 1),
});

/** Of so many `tries`, each brings one with the same luck. */
const tried = (expected: number, tries: number): Luck => {
  const rare = expected / tries;
  return {
    none: (1 - rare) ** tries,
    next: (cases) => ((tries - cases) * (rare / (1 - rare))) / (cases + 1),
  };
};

/** Of `all`, among which are so many `rare` ones, so many are `drawn`: how many of these are rare. */
const drawnFrom = (all: number, rare: number, drawn: number): Luck => {
  const [less, more] = [Math.min(rare, drawn), Math.max(rare, drawn)];
  let none = 1;
  for (let one = 0; one < less; one++) none *= (all - more - one) / (all - one);
  return {
    none,
    next: (cases) =>
      ((rare - cases) * (drawn - cases)) / ((cases + 1) * (all - more - less + cases + 1)),
  };
};

/** How likely at least `seen` cases are. Summed up exactly, as the room below is too narrow for so few. */
function atLeast(seen: number, { none, next }: Luck): number {
  let [one, fewer] = [none, 0];
  // More than fifty where fewer than four are expected: never.
  for (let cases = 0; cases < Math.min(seen, 50); cases++) {
    fewer += one;
    one *= next(cases);
  }
  return 1 - fewer;
}

/**
 * The room around `usual` for a share counted on `whole` cases. On the angle scale (arcsine of the
 * root), where a share swings alike wherever it lies: near 0 the room is lopsided, as it should be,
 * and it never leaves 0 to 1. Counts that are no share (`share: false`) swing alike on the scale of the
 * root itself: their room is wider, and has no upper end.
 *
 * A usual that was counted itself (`on`) swings as well. The two add up (1/`whole` and 1/`on`), which is
 * the test of two shares against each other.
 */
export function roomOf(
  usual: number,
  whole: number,
  confidence: Confidence = 0.95,
  { on = Infinity, share = true }: Against = {},
): Room {
  if (!(whole > 0)) return { low: 0, high: share ? 1 : Infinity };
  const swing = (REACH[confidence] / 2) * Math.sqrt(1 / whole + 1 / on);
  if (!share) {
    const root = Math.sqrt(Math.max(0, usual));
    return { low: Math.max(0, root - swing) ** 2, high: (root + swing) ** 2 };
  }
  const angle = Math.asin(Math.sqrt(Math.min(1, Math.max(0, usual))));
  const at = (turn: number) => Math.sin(Math.min(Math.PI / 2, Math.max(0, turn))) ** 2;
  return { low: at(angle - swing), high: at(angle + swing) };
}

/** What was counted in all of them together, without those that nobody knows. */
export function totalOf(counted: readonly Counted[]): { part: number; whole: number } {
  let [part, whole] = [0, 0];
  for (const one of counted) {
    if (one.part === null || one.whole === null) continue;
    part += one.part;
    whole += one.whole;
  }
  return { part, whole };
}

/** The fewest cases that are enough to say something of a share or a count that is usually `usual`. */
export const enoughFor = (usual: number, share: boolean): number =>
  LEAST_EXPECTED / (share ? Math.min(usual, 1 - usual) : usual);

/** The share all of them make together: the usual of a course that names no other. */
export function usualOf(counted: readonly Counted[]): number | null {
  const { part, whole } = totalOf(counted);
  return whole > 0 ? part / whole : null;
}

/** On which side of a room a share lies; one on its edge is in it. */
export const sideOf = (share: number, { low, high }: Room) =>
  share > high ? "above" : share < low ? "below" : "within";

/** The cases a share of `whole` was: 4 of 49 are 4 again, and not a hair less, which counts as 3. */
function countOf(share: number, whole: number): number {
  const count = share * whole;
  const near = Math.round(count);
  return Math.abs(count - near) < 1e-6 ? near : count;
}

/** Whether a stretch differs from the usual by more than chance allows (`roomOf`). */
export function verdictOf(
  { part, whole }: Counted,
  usual: number,
  confidence: Confidence = 0.95,
  { on = Infinity, about = false, share = true }: Against = {},
): Verdict {
  if (part === null || whole === null) return "unknown";
  if (whole <= 0) return "few";
  const room = roomOf(usual, whole, confidence, { on, share });
  const side = sideOf(part / whole, room);
  // What to expect if the two were alike: of an exact usual its share, else that of both together.
  const exact = on === Infinity;
  const cases = exact ? 0 : countOf(usual, on);
  const alike = exact ? usual : (part + cases) / (whole + on);
  // Of a share there are two kinds, those that did and those that did not, and the rarer one counts.
  const rare = !share || alike < 0.5;
  const rarer = rare ? alike : 1 - alike;
  // Of the two, the one counted on fewer says whether there are enough.
  const expected = Math.min(whole, on) * rarer;
  // Where the usual is none or all of them there is no rarer kind to wait for.
  if (rarer === 0 || expected >= LEAST_EXPECTED) return side;
  // Fifty where one was expected are no few: what chance cannot bring about is said all the same.
  const casesOf = (did: number, all: number) => (rare ? did : all - did);
  const mine = casesOf(part, whole);
  const theirs = exact ? 0 : casesOf(about ? Math.round(cases) : cases, on);
  const own = whole <= on;
  const seen = own ? mine : theirs;
  const many = side === (rare === own ? "above" : "below");
  if (side === "within" || (many && seen < LEAST_EXPECTED)) return "few";
  // Beside an exact usual what is expected stands whatever was seen, and none where few are expected
  // says nothing. Beside counts fewer are expected the fewer there are, so that none of ten would be
  // too few to say what one of ten says: there both sides count, and what was seen itself by half, as
  // the comparison above does it for many.
  if (exact && !many) return "few";
  const [both, all] = [mine + theirs, whole + on];
  // Held against counts, all cases there are fall to one of the two, and to the smaller as often as it
  // is large: rare ones of a share are dealt out with all others, of counts each by itself.
  const chance = exact
    ? share
      ? tried(expected, whole)
      : coming(expected)
    : share
      ? drawnFrom(all, both, Math.min(whole, on))
      : tried(expected, both);
  const orMore = atLeast(seen, chance);
  const half = (orMore + atLeast(seen + 1, chance)) / 2;
  const luck = exact ? orMore : many ? half : 1 - half;
  if (luck < (1 - confidence) / 2) return side;
  if (exact) return "few";
  // Where the room alone has judged a pair that lies less far apart, this one is not less clear. Of
  // those out of the room it is the one with the most of the rarer kind, so the nearest to half and half.
  const above = side === "above";
  const past = ({ low, high }: Room, of: number, up: boolean) =>
    up ? Math.floor(high * of) + 1 : Math.ceil(low * of) - 1;
  const ends = [
    past(room, whole, above) + cases,
    // About so many are the ones they are: only the stretch could have been another.
    part +
      (about
        ? cases
        : past(roomOf(part / whole, on, confidence, { on: whole, share }), on, !above)),
  ];
  const [least, most] = [Math.min(...ends), Math.max(...ends)];
  const nearest = least + Math.min(most - least, Math.max(0, Math.round(all / 2 - least)));
  const enough = (Math.min(whole, on) * (share ? Math.min(nearest, all - nearest) : most)) / all;
  return enough >= LEAST_EXPECTED ? side : "few";
}
