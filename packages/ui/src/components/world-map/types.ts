import type { useRender } from "@base-ui/react/use-render";

/**
 * A country and its amount, as a caller hands it to a `WorldMap`. One given twice is drawn once,
 * with the sum: its name and where it leads are the first's, and `text` and `detail` are left out,
 * since they speak of one part of it.
 */
export type WorldMapCountry = {
  /**
   * Its ISO 3166-1 alpha-2 code: „DE“. Kosovo is `XK`. A code the map has no place for (an empty
   * one, for visitors from nowhere known) is named in a line under it.
   */
  code: string;
  /**
   * How much. Nought, `null` and a value that is no number (`NaN`) are nothing, as a country left
   * out is. With a `text`, `null` and `NaN` say that there is an amount and no number to colour it
   * by („12,50 CHF“ on a map in euros, with no rate for it).
   */
  value: number | null;
  /** Its name, where the everyday one of the map's language is not the one to say („England“). */
  name?: string;
  /**
   * Words in the place of the amount and its unit, for one that is not to be read as a number:
   * „unter 10 Besucher“. The colour still goes by `value`. One without a value has no colour of the
   * scale and is never the one with the most, but is read, listed and pressed as the others are,
   * after them. Several of them for one country go into one text („12,50 CHF und 40,00 $“): of a
   * country given twice only the numbers can be put together.
   */
  text?: string;
  /**
   * The currency `text` is in, where it is not the one of the map's `format`: „CHF“ (ISO 4217). It
   * is what stands beside the glyphs while the amounts are hidden, since nothing is read out of a
   * `text`. Left out, that is the map's own, and nothing where there is no `value` either.
   */
  currency?: string;
  /** A second fact, quieter, after the amount: „57 %“. Hidden with the amounts. */
  detail?: string;
  /** Where the country leads: its shape is the link. */
  href?: string;
  /** A router's link in place of the `<a>` (`<Link href="…" prefetch={false} />`). */
  render?: useRender.RenderProp;
};
