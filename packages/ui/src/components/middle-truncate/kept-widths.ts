/**
 * The drawn widths of one text's cuts, kept. A `MiddleTruncate` beside a column that eases open (a
 * `DetailPaneLayout` by a `FileGrid`) gets a new room in every frame, and the search for its cut
 * asks for nearly the same strings again. Measured on the page, new strings are a forced layout (a
 * write, then a read). A width depends on the text and on how it is drawn, never on the room, so a
 * kept one is as good as a new measure while the drawing stays.
 *
 * What it keeps is bounded by the strings one cut of one text can be (about `keep + 1` times its
 * letters); make one per text.
 */
export class KeptWidths {
  private readonly widths = new Map<string, number>();
  private drawn: string | undefined;

  /** The drawn width of `text`, if it was measured since the drawing last changed. */
  get(text: string): number | undefined {
    return this.widths.get(text);
  }

  set(text: string, width: number): void {
    this.widths.set(text, width);
  }

  /**
   * Names how the text is drawn now (its computed font, as one string). Called before the widths
   * of a fit are asked for: a name other than the last drops every kept one.
   */
  drawnWith(drawing: string): void {
    if (drawing !== this.drawn) this.widths.clear();
    this.drawn = drawing;
  }

  /** Drops every kept width, for a change the name does not show (a web font that arrives). */
  clear(): void {
    this.widths.clear();
  }
}
