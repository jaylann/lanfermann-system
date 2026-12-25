import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

/**
 * Holds a small mark (an arrow, a chevron) to the letter it follows, so the mark never starts a
 * line alone. Put the mark into it, right after the text:
 *
 *   Repository auf GitHub<LineGlue><Glyph /></LineGlue>
 *
 * Two things hold it. A line may break before and after a box such as an `<svg>`, whatever
 * character stands beside it, so it is the nowrap that holds the mark to the character. This span
 * must stay inline: as a box of its own (`inline-block`) the line breaks before it. The character
 * holds the span to the text: the combining grapheme joiner (U+034F) is unseen, forbids a break on
 * either side, and counts as part of the letter before it. A word joiner (U+2060) does not do the
 * last of these: where a long word has to be cut (`wrap-anywhere`), Chromium cuts between the two.
 *
 * It needs a letter to hold on to. After a box (a `Badge`, an icon) the line may still break,
 * unless the text around all of them is `whitespace-nowrap`.
 */
export function LineGlue({ className, children, ...props }: ComponentProps<"span">) {
  return (
    <span className={cn("whitespace-nowrap", className)} {...props}>
      <span aria-hidden>&#847;</span>
      {children}
    </span>
  );
}
