import { type Band, bandOf, type BandTone } from "@/lib/bands";

/** What a score is held against, as a `ScoreRing` takes it (`change`). */
export type ScoreRingChange = {
  /**
   * The earlier score, on the same scale. `null` where there is none: the ring then shows its
   * score alone, as it does where the score itself was not measured. An earlier 0 is a score. A
   * page that has only the difference writes `from: value - 5`.
   */
  from: number | null;
};

/** How a score moved, as `scoreChange` works it out. */
export type ScoreMove = {
  /** Which way it went; `flat` where the points round to nothing. */
  trend: "up" | "down" | "flat";
  /** By how many points, with its sign; 0 where it is flat. */
  points: number;
  tone: "positive" | "negative" | "neutral";
};

const rank: Record<Exclude<BandTone, "neutral">, number> = { danger: 0, warning: 1, success: 2 };

const rankOf = (band: Band | undefined) =>
  band && band.tone !== "neutral" ? rank[band.tone] : undefined;

/**
 * Which way is good news, read from what the bands say of the two ends of the scale: `up` for a
 * score that is good from 90, `down` for a load that is good up to 20. `none` where they do not
 * say: the ends are as good as each other, one of them is `neutral` or in no band, or a band
 * between them is better than both, so that neither way is good all along. A band outside the
 * scale has no say.
 */
export function goodWay(bands: readonly Band[], min: number, max: number): "up" | "down" | "none" {
  const low = rankOf(bandOf(min, bands));
  const high = rankOf(bandOf(max, bands));
  if (low === undefined || high === undefined || low === high) return "none";
  const best = Math.max(low, high);
  const isBetterBetween = bands.some(
    (band) => (band.from ?? min) <= max && (band.upTo ?? max) >= min && (rankOf(band) ?? 0) > best,
  );
  if (isBetterBetween) return "none";
  return high > low ? "up" : "down";
}

/**
 * How a score moved against the earlier one, or `undefined` where there is nothing to say: either
 * of the two is missing. It is the difference itself, in points: from 60 to 75 is „+15“, never
 * „+25 %“. The ring writes whole numbers, so less than half a point is no change. The same rule
 * as a `DatabaseView`'s change in points (a test holds the two together).
 */
export function scoreChange(
  value: number | null,
  change: ScoreRingChange | undefined,
  good: "up" | "down" | "none",
): ScoreMove | undefined {
  const from = change?.from ?? null;
  if (value === null || from === null || Number.isNaN(value) || Number.isNaN(from)) {
    return undefined;
  }
  const points = value - from;
  if (Math.abs(points) < 0.5) return { trend: "flat", points: 0, tone: "neutral" };
  const trend = points > 0 ? "up" : "down";
  const tone = good === "none" ? "neutral" : trend === good ? "positive" : "negative";
  return { trend, points, tone };
}
