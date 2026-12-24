import { useMemo } from "react";

import { useMasked } from "@/components/masked/mask-context";
import { type MaskUnit, maskUnit } from "@/components/masked/mask-unit";
import { MASK_LENGTH, MaskedValue } from "@/components/masked/masked-glyphs";
import { known } from "@/internal/chart/scale";
import { shortLabel } from "@/internal/chart/time";
import {
  type UsualBetter,
  type UsualColors,
  type UsualPaint,
  usualPaint,
} from "@/internal/chart/usual";
import { formatNumber, numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";
import type { Messages } from "@/locale/messages";

import { type ExpectationData, type Reading, readingOf, type Standing, timeOf } from "./reading";
import { wideOf } from "./room";

/** The words an `Expectation` says on its own (`words`). */
export type ExpectationWords = Messages["expectation"];

/** What an expectation is drawn from, and how: the same props large and in a row. */
export type ExpectationOptions = ExpectationData & {
  /**
   * Whether the answer says how many days it would take („erst nach 88 Tagen“) where the expected change
   * is too small for its own. `false` where nobody would wait that long. It is left out by itself
   * where nobody can say: chance is given for each day, and how it goes on after them is not.
   */
  needs?: boolean;
  /**
   * The two colours of a change beyond chance. `status` (the default): green for good news, red for
   * bad. `accent`: Indigo in place of the green, for a page that keeps to one hue. Words and the side
   * of the grey ground say it as well.
   */
  colors?: UsualColors;
  /**
   * Which way of the figure is good news. Left out, the way that is expected. Give it where a page
   * expects what it does not hope for (`expected={-0.05}` orders after a higher price: `more`), or
   * `neither` where it is only different.
   */
  better?: UsualBetter;
  /**
   * How a change is written, as `Intl.NumberFormat` options. Without it in percent, with one decimal
   * under ten, or with at most one decimal before a `unit`.
   */
  format?: Intl.NumberFormatOptions;
  /**
   * A unit `Intl` has no word for, written after every figure. What is held against each other are
   * means and not sums, so say per what: „Laibe je Abend“, „kWh am Tag“.
   */
  unit?: string;
  /** The locale the figures and dates are written with; else that of the nearest `LocaleProvider`. */
  locale?: string;
  /**
   * Whether the figures are hidden: glyphs stand in their place, with their sign, and assistive tech hears
   * „Ausgeblendet“, while the picture, the days and the answer stay. Left out, it follows the nearest
   * `MaskProvider`.
   */
  masked?: boolean;
  /** Its own words, for one worded without a `LocaleProvider`. Each one left out is the provider's. */
  words?: Partial<ExpectationWords>;
};

/** Stands in a sentence where a figure is hidden; `Written` puts the glyphs there. */
const HIDDEN = "\uE000";

/** How wide a sentence is, a hidden figure of it as its glyphs are: each with its gap as an H. */
export const widthOf = ({ unit }: Look, text: string): number =>
  wideOf(
    unit ? text.replaceAll(HIDDEN, `${unit.before}${"H".repeat(MASK_LENGTH)}${unit.after}`) : text,
  );

export type Look = {
  reading: Reading;
  words: ExpectationWords;
  tag: string;
  /** What the glyphs of a hidden figure stand beside; undefined while they are shown. */
  unit: MaskUnit | undefined;
  /** What assistive tech hears for one. */
  hidden: string;
  /**
   * A change in the direction that was expected, as the figure's own with its sign: „-15 %“. `exact`
   * with its decimal above ten percent as well, for two figures that are compared on one day.
   */
  change: (change: number, exact?: boolean) => string;
  /** How far something reaches, without a sign: „8,9 %“. */
  reach: (size: number, exact?: boolean) => string;
  /** The `n`th day: „24. Nov.“, which never breaks. */
  day: (n: number) => string;
  /** Null for a change within chance, and for one nobody judges. */
  paint: (standing: Standing | null) => UsualPaint | null;
  /** Whether it is said how many days it would take. */
  saysNeeds: boolean;
};

/** Everything the drawing and its words need besides where they stand. */
export function useLook({
  from,
  days,
  expected,
  chance,
  judgedFrom,
  measured,
  needs: saysNeeds = true,
  colors,
  better,
  format,
  unit,
  locale,
  masked: maskedProp,
  words,
}: ExpectationOptions): Look {
  const { tag: provided, messages } = useLocale();
  const masked = useMasked(maskedProp);
  const tag = locale ?? provided;
  // Kept while a day is read: nothing of it changes then, and all of it is drawn from this.
  return useMemo(() => {
    const reading = readingOf({ from, days, expected, chance, judgedFrom, measured });
    const { up } = reading;
    const suffix = unit === undefined ? "" : `\u00a0${unit}`;
    const formatOf = (value: number, exact: boolean, options?: Intl.NumberFormatOptions) => {
      if (format || unit !== undefined)
        return numberFormatter(tag, { ...(format ?? { maximumFractionDigits: 1 }), ...options });
      // One decimal under ten percent, none where it would be a nought.
      const tenths = Math.round(Math.abs(value) * 1000);
      const digits = (exact || tenths < 100) && tenths % 10 !== 0 ? 1 : 0;
      return numberFormatter(tag, {
        ...{ style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits },
        ...options,
      });
    };
    const signed = (value: number, exact: boolean) => {
      const written = formatOf(value, exact, { signDisplay: "exceptZero" });
      const text = written.format(value);
      if (!masked) return `${text}${suffix}`;
      // Which way it went stays, or colour and height alone would say it, and a hoped-for fall goes up.
      return `${text === written.format(0) ? "" : value < 0 ? "-" : "+"}${HIDDEN}`;
    };
    // A run of a year ends on the day of the year it began on.
    const dates = { locale: tag, withYear: reading.days.length > 360, zone: "UTC" };
    const glyphs = maskUnit(tag, format ?? (unit === undefined ? { style: "percent" } : {}));
    return {
      ...{ reading, tag, saysNeeds },
      words: { ...messages.expectation, ...words },
      unit: masked ? { ...glyphs, after: glyphs.after + suffix } : undefined,
      hidden: messages.masked.hidden,
      change: (change, exact = false) => signed(change * up + 0, exact),
      reach: (size, exact = false) =>
        masked ? HIDDEN : `${formatOf(size, exact).format(size)}${suffix}`,
      day: (n) => {
        const time = timeOf(from, n);
        return known(time) ? shortLabel(time, "day", dates).replaceAll(" ", "\u00a0") : "";
      },
      paint: (standing) =>
        standing === null || standing === "within"
          ? null
          : usualPaint(
              (standing === "with") === (up === 1) ? "more" : "less",
              // Where no change is expected, neither way is good news by itself.
              better ?? (reading.size === 0 ? "neither" : up === 1 ? "more" : "less"),
              colors,
            ),
    };
  }, [
    from,
    days,
    expected,
    chance,
    judgedFrom,
    measured,
    saysNeeds,
    colors,
    better,
    format,
    unit,
    tag,
    masked,
    words,
    messages,
  ]);
}

/** A hidden figure in a sentence, with the sign before it. */
const HIDDEN_AT = new RegExp(`([+±-]?${HIDDEN})`);

/** What stands beside the glyphs of a hidden figure, its sign as well: no line breaks between them. */
export const glyphsOf = ({ unit }: Look, figure: string): MaskUnit | undefined =>
  unit && { ...unit, before: `${figure.slice(0, figure.indexOf(HIDDEN))}${unit.before}` };

/** A sentence, with glyphs where a figure of it is hidden. */
export function Written({ look, children }: { look: Look; children: string }) {
  if (!look.unit) return children;
  return children.split(HIDDEN_AT).map((piece, index) =>
    index % 2 === 0 ? (
      piece
    ) : (
      <span key={index}>
        <MaskedValue unit={glyphsOf(look, piece)} />
        <span className="sr-only">{spoken(look, piece)}</span>
      </span>
    ),
  );
}

/** The same as plain text, for what is only heard. */
export const spoken = ({ hidden }: Look, text: string): string => text.replaceAll(HIDDEN, hidden);

/** An answer in words: its first ones set off, in the colour of the news, and what is said after them. */
export type Answer = { lead: string; tone?: string | undefined; rest?: string | undefined };

/** How it stands, by stage: what the large picture says over itself. */
export function answerOf(look: Look): Answer {
  const { reading, words, day, change } = look;
  const { stage, tells, needs, now, outcome, size, compared, days, missing, counted } = reading;
  const plain = plainAnswerOf(look);
  if (plain) return plain;
  if (!now)
    return tells === null
      ? { lead: words.never(days.length), rest: needsWords(look, needs) }
      : { lead: words.tells(change(size), day(tells)) };
  const tone = look.paint(now.standing)?.text;
  const tooSmall =
    missing > 0
      ? words.tooFew(change(size), counted, stage === "done")
      : words.tooSmall(change(size), days.length);
  const stands = { with: words.beyond, against: words.against, within: words.within };
  const said = now.standing === null ? judgedWords(look) : stands[now.standing];
  if (stage === "running") {
    const isPlain = now.standing === null || now.standing === "within";
    return {
      lead: words.soFar(change(now.change)),
      tone,
      rest: isPlain && tells === null ? `${said}, ${tooSmall}` : said,
    };
  }
  if (outcome === "came") return { lead: words.came, tone, rest: words[compared ?? "beyond"] };
  if (outcome === "opposite") return { lead: words.opposite, tone };
  if (outcome === "missed") return { lead: words.missed, rest: words.within };
  if (now.standing === null) return { lead: words.untold, rest: said };
  return { lead: words.untold, rest: tells === null ? tooSmall : words.either };
}

/** The same in a row. */
export function shortAnswerOf(look: Look): Answer {
  const { reading, words, day, change } = look;
  const { stage, tells, needs, now, outcome, size } = reading;
  const plain = plainAnswerOf(look);
  if (plain) return plain;
  if (!now)
    return tells === null
      ? { lead: words.neverShort, rest: needsWords(look, needs) }
      : { lead: words.tellsShort(day(tells)) };
  const tone = look.paint(now.standing)?.text;
  const measured = change(now.change);
  if (stage === "running") {
    const ahead = tells !== null && tells > now.n ? words.tells(change(size), day(tells)) : null;
    const later = tells === null ? words.neverLater : (ahead ?? words.within);
    const stands = { with: words.beyond, against: words.against, within: later };
    return { lead: words.soFar(measured), tone, rest: stands[now.standing ?? "within"] };
  }
  const leads = {
    came: words.came,
    opposite: words.oppositeShort,
    missed: words.missed,
    untold: words.untold,
  };
  return { lead: leads[outcome ?? "untold"], tone, rest: measured };
}

/**
 * What there is to say, large and in a row, where no expectation can come true or fail: nobody counted
 * a day, nobody knows how far chance reaches, or no change is expected. Null for any other.
 */
function plainAnswerOf(look: Look): Answer | null {
  const { reading, words, change, paint } = look;
  const { blank, days, isKnown, isLeast, size, now, stage } = reading;
  if (blank) return { lead: words.notCounted(days.length) };
  if (isKnown && size > 0) return null;
  const lead = !now
    ? words.expected(change(size))
    : (stage === "done" ? words.measured : words.soFar)(change(now.change));
  // Within what chance does at least it is chance, however much further that goes.
  if (now?.standing === "within") return { lead, rest: words.within };
  if (!isKnown) return { lead, rest: isLeast ? words.leastChance : words.noChance };
  if (!now) return { lead };
  if (now.standing === null) return { lead, rest: judgedWords(look) };
  return { lead, tone: paint(now.standing)?.text, rest: words.beyond };
}

/** From which day on it is judged: the first one that was counted, or may still be. */
function judgedWords({ reading: { days, judgedFrom }, words, day }: Look): string {
  const first = days.find(({ n, missing }) => n >= judgedFrom && !missing);
  return words.judgedFrom(day(first?.n ?? judgedFrom));
}

const needsWords = ({ words, tag, saysNeeds }: Look, needs: number): string | undefined =>
  saysNeeds && Number.isFinite(needs)
    ? words.needs(formatNumber(needs, { locale: tag }))
    : undefined;
