/**
 * Holds a small mark (an arrow, a chevron) to the letter it follows, so the mark never starts a
 * line alone. Put it before the mark, in a plain inline `whitespace-nowrap` span around the two:
 *
 *   <span className="whitespace-nowrap"><LineGlue /><Glyph /></span>
 *
 * Both halves are needed. A line may break before and after a box such as an `<svg>`, whatever
 * character stands beside it, so it is the span that holds the mark to the glue. The span may be
 * no box of its own (`inline-block`), or the line breaks before it. The glue holds the span to
 * the text: the combining grapheme joiner (U+034F) is unseen, forbids a break on either side, and
 * counts as part of the letter before it. A word joiner (U+2060) does not do the last of these:
 * where a long word has to be cut (`wrap-anywhere`), Chromium cuts between the two.
 *
 * It needs a letter to hold on to. After a box (a `Badge`, an icon) the line may still break,
 * unless the text around all of them is `whitespace-nowrap`.
 */
export function LineGlue() {
  return <span aria-hidden>&#847;</span>;
}
