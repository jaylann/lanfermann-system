/**
 * Bands: what a number means by the range it falls in. A Lighthouse score of 74 „needs work“, a
 * load time under 2,5 seconds is good. A band gives its range a tone, which a `DatabaseView`'s
 * number cell and a `ScoreRing` draw. Server-safe.
 */

/** What a band says about its numbers. `neutral` says nothing: the text colour. */
export type BandTone = "success" | "warning" | "danger" | "neutral";

/**
 * One range of a banded number and what it means. `from` is its lowest number, `upTo` its
 * highest, both counted in; a band with neither takes whatever the ones before it left.
 */
export type Band = {
  /**
   * What a record names the band by (a number property's `band` in a `DatabaseView`). Without it
   * its tone does: `"success"`, and `"success-2"` for the next of that tone. Two ranges with the
   * same `id` are one band. Where filters are kept and a tone comes twice, give both an `id`: the
   * counted name goes with their order. Not `"__none__"`, `"__value__"` or one that begins with
   * `"unknown:"`, which a filter reads as something else.
   */
  id?: string;
  /** The lowest number in the band („ab 90“). Without it, the band has no lower end. */
  from?: number;
  /** The highest number in the band („bis 2500“). Without it, the band has no upper end. */
  upTo?: number;
  tone: BandTone;
  /**
   * What the band is called, a word or two in sentence case: „Gut“, „Ausbaufähig“. Assistive
   * tech hears it after the number, since a colour says nothing there. Without it, the tone's
   * own word in the page's language.
   */
  label?: string;
};

/**
 * The band a number falls in: the first of `bands`, in their order, whose range holds it.
 * Write them from best to worst, or the other way: `[{ from: 90, tone: "success" }, { from: 50,
 * tone: "warning" }, { tone: "danger" }]` for a score, `[{ upTo: 2500, tone: "success" },
 * { upTo: 4000, tone: "warning" }, { tone: "danger" }]` for a time where less is better. No
 * number (`null`, `undefined`, `NaN`) is in no band, and neither is one that no range holds.
 */
export function bandOf(
  value: number | null | undefined,
  bands: readonly Band[] | undefined,
): Band | undefined {
  if (value === null || value === undefined || Number.isNaN(value) || !bands) return undefined;
  return bands.find(
    (band) =>
      (band.from === undefined || value >= band.from) &&
      (band.upTo === undefined || value <= band.upTo),
  );
}

/** Lighthouse's own bands for a score from 0 to 100: good from 90, needs work from 50, else poor. */
export const lighthouseBands: readonly Band[] = [
  { from: 90, tone: "success" },
  { from: 50, tone: "warning" },
  { tone: "danger" },
];
