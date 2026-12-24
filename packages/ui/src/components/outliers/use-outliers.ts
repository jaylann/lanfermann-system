"use client";

import { type ComponentProps, type ReactNode, useMemo } from "react";

import { useMasked } from "@/components/masked/mask-context";
import { type MaskUnit, maskUnit } from "@/components/masked/mask-unit";
import type { AmountUnit } from "@/internal/chart/amount";
import { axisDigits } from "@/internal/chart/format";
import { signedFormat } from "@/internal/chart/steps";
import type { UsualBetter, UsualColors } from "@/internal/chart/usual";
import { numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import {
  type Held,
  isOutside,
  type Judged,
  type OutlierPart,
  ranked,
  rateDigits,
  unstopped,
} from "./outliers";

/** The words an `OutlierPlot` and an `OutlierList` say on their own (`words`). */
export type OutlierWords = {
  /** The line every part is held against: „Die anderen“. */
  others: string;
  /** The ground around it: „Was der Zufall hergibt“. */
  chance: string;
  /** The two sides of that line, over the list: „niedriger“ and „höher“. */
  lower: string;
  higher: string;
  /** What the rate is: „Belegt“. */
  rate: string;
  /** What the distance to the others is worth, with its unit: „Unterschied in Plätzen“. */
  worth: string;
  /** What the thickness of a bar and the size of a disc say; given the word for `worth`. */
  thickness: (worth: string) => string;
  size: (worth: string) => string;
  /** The others' rate after a part's own: „statt 48,5 %“. */
  instead: (others: string) => string;
  /**
   * The two ends of the plot's height: „viele Plätze, bis 1.200“, „wenige Plätze, ab 70“; without a
   * count where the parts are all about as large, and none stands at an end.
   */
  many: (count?: string, unit?: string) => string;
  few: (count?: string, unit?: string) => string;
  /** In the place of what a part is worth where there is too little to judge: „zu wenige Plätze“. */
  tooFew: (unit?: string) => string;
  /** In the place of a rate nobody knows. */
  unknown: string;
  /** After the name of a part that is still being counted. */
  incomplete: string;
  /** The heads over the parts that don't differ and those nobody can judge, and their counts. */
  within: string;
  unjudged: string;
  withinCount: (count: number) => string;
  unjudgedCount: (count: number) => string;
  /** Where no part differs: „Kein Kurs weicht mehr ab, als der Zufall hergibt.“ */
  nobody: string;
  /** Where there is one part alone, which has nothing to be held against. */
  alone: string;
  /** The key that unfolds the rest: with some that stand, with none, and once it is open. */
  more: (count: number) => string;
  all: (count: number) => string;
  fewer: string;
  /** After a distance between two percentages on the plot's scale: „+10 Pkt.“. */
  points: string;
};

/** What an `OutlierPlot` and an `OutlierList` both take, so that one can stand in the other's place. */
export type OutlierProps = Omit<ComponentProps<"figure">, "children"> & {
  /** The parts, in any order: the figure puts first those that really differ. */
  data: readonly OutlierPart[];
  /** What the figure shows, in a few words: its accessible name. */
  label: string;
  /** What the rates are counted on: `{ one: "Platz", other: "Plätze" }`. */
  unit?: AmountUnit;
  /**
   * What the distance to the others is worth, where that is not some more or fewer of `unit`: among
   * sales, `{ one: "Reklamation", other: "Reklamationen" }`. A `format` with a unit of its own (a
   * currency) needs neither.
   */
  worthUnit?: AmountUnit;
  /**
   * How what a part is worth is written, as `Intl.NumberFormat` options; always with its sign. Whole
   * numbers when left out.
   */
  format?: Intl.NumberFormatOptions;
  /**
   * How a rate is written. A percent with one decimal when left out, more where the rates are tiny. A
   * rate need not be a share: orders per visit, minutes per call.
   */
  rateFormat?: Intl.NumberFormatOptions;
  /** The language of the numbers; the `LocaleProvider`'s when left out. */
  locale?: string;
  /**
   * Which two colours say on which side a part stands. `status` (the default) is green for what is
   * good news and red for what is not; `accent` is Indigo in place of the green, for a page that
   * keeps to one hue. The side and the sign say it as well.
   */
  colors?: UsualColors;
  /**
   * Which side is good news: `more` (the default) for seats taken, `less` for parcels sent back,
   * `neither` where a part is only different, which is then drawn in the text colour.
   */
  better?: UsualBetter;
  /**
   * Whether the amounts are hidden: glyphs stand in the place of what the parts are worth and of how
   * many they were counted on, and assistive tech hears „Ausgeblendet“. The rates stay, and so do the
   * marks: who differs is what the figure says. Left out, it follows the nearest `MaskProvider`.
   *
   * The rates and the plot's scale still give a count away to whoever works it out, since chance has
   * the less room the more was counted: `maskScale` hides those as well. Where only the worth is
   * private, `maskCount={false}` leaves the counts.
   */
  masked?: boolean;
  /**
   * Whether the counts are hidden with the amounts, as they are when this is left out. With `false` they
   * are read as ever, at both ends of the plot and in its readout, and only what the parts are worth is
   * glyphs: money, beside people a page counts elsewhere too. It says what `masked` hides, the figure's
   * own or that of a `MaskProvider`: without either it does nothing, nor in an `OutlierList`, which
   * writes no counts.
   *
   * **Give a `worth` of its own with it.** Left out, that is the distance to the others times the count,
   * and whoever reads the rates and the count has it. One that is only that number times a price the
   * reader knows does not stay hidden either.
   *
   * With `maskScale` it does not go together well: a count says how wide the ground is, and a ruler
   * then finds how far each part is from the others, closely where the rates are about a half. The two
   * together keep that from a passing glance only.
   */
  maskCount?: boolean;
  /**
   * Hides with the amounts what the drawing can be measured by: the marks of the plot's scale and every
   * rate. In their place stands on which side of the others a part is („niedriger“, „höher“). Who
   * differs, who by more, and who was counted on more can still be seen. A range that stops at a rate
   * of nought or of all would be a scale as well, so its ground goes on there as far as on the other
   * side. Without `masked` it does nothing.
   *
   * It is a screen, no lock: a part still stands where its cases put it. **Of something rare the counts
   * can be found all the same.** Parts with no case at all stand in one line, which is a rate of nought,
   * and a ruler does the rest; and small parts lie on a grid of whole cases, for whoever takes their
   * places from the page's source. Where nobody may find the counts, don't show the figure.
   */
  maskScale?: boolean;
  /** Whether the marks come in where the figure first shows (the default). Off under reduced motion. */
  drawIn?: boolean;
  /** Whether the parts that don't differ are unfolded from the start. */
  defaultOpen?: boolean;
  /** What stands in the place of the figure while there are no parts. */
  empty?: ReactNode;
  /** The figure's own words, for one worded without a `LocaleProvider`, or for what it is about. */
  words?: Partial<OutlierWords>;
};

/** What a figure's parts say, as they are drawn and as they are said. */
export type OutlierFigures = {
  rows: readonly Held[];
  words: OutlierWords;
  masked: boolean;
  /** Whether the counts are hidden with the amounts (`maskCount`). */
  countless: boolean;
  /** Whether the rates and the scale are hidden as well (`maskScale`). */
  scaleless: boolean;
  /** „Ausgeblendet“, in the place of an amount that is hidden. */
  hidden: string;
  /** A rate as it is written; a nought is a nought, without decimals that say it was nearly one. */
  rate: (value: number) => string;
  /** A part's rate and the others': „31,0 % statt 48,5 %“. */
  rates: (held: Judged) => string;
  /** A part's name, and a word where it is still being counted. */
  named: (part: OutlierPart) => string;
  /** What a part is worth, with its sign and without a unit's word. */
  worth: (value: number) => string;
  /** The word that goes with it, in the singular or the plural; empty where `format` has a unit. */
  worthUnit: (value: number) => string;
  /** On which side of the others one that really differs is; undefined for any other. */
  side: (held: Held) => string | undefined;
  /** What stands beside the glyphs of a hidden worth, and of a hidden rate. */
  mask: MaskUnit;
  rateMask: MaskUnit;
  count: (value: number) => string;
  /** The unit's word in the plural. */
  units: string | undefined;
  /** A round distance on the plot's scale: „+10 Pkt.“, or in the rate's unit. */
  distance: (value: number) => string;
};

/** The parts of a figure judged, ranked and worded. */
export function useOutliers({
  data,
  unit,
  worthUnit = unit,
  format,
  rateFormat,
  locale,
  masked: maskedProp,
  maskCount = true,
  maskScale = false,
  words: wordsProp,
}: Pick<
  OutlierProps,
  | "data"
  | "unit"
  | "worthUnit"
  | "format"
  | "rateFormat"
  | "locale"
  | "masked"
  | "maskCount"
  | "maskScale"
  | "words"
>): OutlierFigures {
  const { messages, tag } = useLocale();
  const language = locale ?? tag;
  const masked = useMasked(maskedProp);
  const [countless, scaleless] = [masked && maskCount, masked && maskScale];
  const rows = useMemo(() => {
    const held = ranked(data);
    return scaleless ? unstopped(held) : held;
  }, [data, scaleless]);
  const words = useMemo(
    (): OutlierWords => ({ ...messages.outliers, ...wordsProp }),
    [messages, wordsProp],
  );
  const { hidden } = messages.masked;

  // The same while the caller's props stay, so that pointing at a mark lays nothing out again.
  return useMemo(() => {
    const digits = rateDigits(rows);
    const rates = rateFormat ?? {
      style: "percent",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    };
    const percent = rates.style === "percent";
    const rate = numberFormatter(language, rates);
    const whole = { ...rates, minimumFractionDigits: 0, maximumFractionDigits: 0 };
    const nought = numberFormatter(language, whole);
    const amounts = format ?? { maximumFractionDigits: 0 };
    // By the digits it is written with: „1 Buchung“ for 0,97, but „1,0 Stunden“.
    const plural = new Intl.PluralRules(language, amounts);
    const count = numberFormatter(language);
    // With the typographic minus, as what a part is worth has it.
    const written = (value: number) =>
      (value === 0 ? nought : rate).format(value).replace("-", "\u2212");
    return {
      rows,
      words,
      masked,
      countless,
      scaleless,
      hidden,
      rate: written,
      rates: (held) => `${written(held.rate)} ${words.instead(written(held.others))}`,
      named: ({ name, incomplete }) => (incomplete ? `${name}, ${words.incomplete}` : name),
      worth: signedFormat(language, amounts),
      worthUnit: (value) => {
        if (!worthUnit || (amounts.style ?? "decimal") !== "decimal") return "";
        // Hidden it is always the plural, or the word would say that the amount is one.
        const one = !masked && plural.select(Math.abs(value)) === "one";
        return one ? worthUnit.one : worthUnit.other;
      },
      side: (held) =>
        isOutside(held) ? (held.stand === "more" ? words.higher : words.lower) : undefined,
      mask: maskUnit(language, amounts),
      rateMask: maskUnit(language, rates),
      count: (value) => count.format(value),
      units: unit?.other,
      distance: (value) => {
        const size = percent ? 100 : 1;
        const own = percent ? {} : rates;
        const written = signedFormat(language, {
          ...own,
          minimumFractionDigits: 0,
          maximumFractionDigits: axisDigits([value * size], language, own),
        })(value * size);
        return percent ? `${written}\u00a0${words.points}` : written;
      },
    };
  }, [
    rows,
    words,
    masked,
    countless,
    scaleless,
    hidden,
    unit,
    worthUnit,
    format,
    rateFormat,
    language,
  ]);
}
