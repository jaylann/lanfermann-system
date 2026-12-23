/**
 * What chance allows: how far a share may lie from the usual one without meaning anything, for the
 * number of cases it was counted on. Few cases swing far, many hardly at all, so every stretch of a
 * course has a room of its own.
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

/** The standard deviations each of them reaches to either side. */
const REACH: Record<Confidence, number> = { 0.9: 1.645, 0.95: 1.96, 0.99: 2.576 };

/** Fewer than this many expected cases, of those that did or of those that did not, say nothing. */
const LEAST_EXPECTED = 4;

/**
 * How likely at least `seen` cases are where so few are expected of `whole`: summed up exactly, as
 * the room below is too narrow by then. `rare` is how often one occurs.
 */
function atLeast(seen: number, whole: number, rare: number): number {
  let [one, fewer] = [(1 - rare) ** whole, 0];
  // More than fifty where fewer than four are expected: never.
  for (let cases = 0; cases < Math.min(seen, 50); cases++) {
    fewer += one;
    one *= ((whole - cases) / (cases + 1)) * (rare / (1 - rare));
  }
  return 1 - fewer;
}

/**
 * The room around `usual` for a share counted on `whole` cases. On the angle scale (arcsine of the
 * root), where a share swings alike wherever it lies: near 0 the room is lopsided, as it should be,
 * and it never leaves 0 to 1.
 */
export function roomOf(usual: number, whole: number, confidence: Confidence = 0.95): Room {
  if (!(whole > 0)) return { low: 0, high: 1 };
  const angle = Math.asin(Math.sqrt(Math.min(1, Math.max(0, usual))));
  const swing = REACH[confidence] / (2 * Math.sqrt(whole));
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

/** Whether a stretch differs from the usual by more than chance allows. */
export function verdictOf(
  { part, whole }: Counted,
  usual: number,
  confidence: Confidence = 0.95,
): Verdict {
  if (part === null || whole === null) return "unknown";
  if (whole <= 0) return "few";
  // Where the usual is none or all of them there is no rarer kind to wait for.
  const rarer = Math.min(usual, 1 - usual);
  const side = sideOf(part / whole, roomOf(usual, whole, confidence));
  if (rarer === 0 || whole * rarer >= LEAST_EXPECTED) return side;
  // Fifty where one was expected are no few: what chance cannot bring about is said all the same.
  const seen = usual < 0.5 ? part : whole - part;
  const far = side === (usual < 0.5 ? "above" : "below");
  return far && seen >= LEAST_EXPECTED && atLeast(seen, whole, rarer) < (1 - confidence) / 2
    ? side
    : "few";
}
