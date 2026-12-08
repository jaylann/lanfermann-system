/**
 * A measure of drawn text that keeps what it measured. A `MiddleTruncate` beside a column that
 * eases open (a `DetailPaneLayout` by a `FileGrid`) gets a new room in every frame, and the
 * search for its cut asks for nearly the same strings again. Measured on the page, each new
 * string is a forced layout (a write, then a read): about 25ms a frame for a grid of tiles. A
 * width depends on the text and on how it is drawn, never on the room, so a kept one is as good
 * as a new measure while the drawing stays.
 *
 * What it keeps is bounded by the strings one cut of one text can be (about `keep + 1` times its
 * letters); make one per text.
 */
export type CachedMeasure = {
  /** The drawn width of `text`: measured the first time it is asked for, then kept. */
  measure: (text: string) => number;
  /**
   * Names how the text is drawn now (its computed font, as one string). Called before the
   * measures of a fit: a name other than the last drops every kept width.
   */
  drawnWith: (drawing: string) => void;
  /** Drops every kept width, for a change the name does not show (a web font that arrives). */
  clear: () => void;
};

/** Wraps `measure` so each string is measured once while its drawing stays (`CachedMeasure`). */
export function cachedMeasure(measure: (text: string) => number): CachedMeasure {
  const widths = new Map<string, number>();
  let drawn: string | undefined;
  return {
    measure: (text) => {
      const kept = widths.get(text);
      if (kept !== undefined) return kept;
      const width = measure(text);
      widths.set(text, width);
      return width;
    },
    drawnWith: (drawing) => {
      if (drawing !== drawn) widths.clear();
      drawn = drawing;
    },
    clear: () => widths.clear(),
  };
}
