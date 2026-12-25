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
 * holds the span to the text: the zero width non-joiner (U+200C) is unseen and counts as part of
 * the letter before it, so no line breaks between the two, after a hyphen or a dash either. Others
 * fail in one place each: before a word joiner (U+2060) Chromium cuts a word that is too long for
 * its line (`wrap-anywhere`), and before a combining grapheme joiner (U+034F) WebKit and Firefox
 * break after a hyphen or a dash.
 *
 * It needs a letter to hold on to. After a box (a `Badge`, an icon) the line may still break,
 * unless the text around all of them is `whitespace-nowrap`.
 */
export function LineGlue({ className, children, ...props }: ComponentProps<"span">) {
  return (
    <span className={cn("whitespace-nowrap", className)} {...props}>
      <span aria-hidden>&#8204;</span>
      {children}
    </span>
  );
}
