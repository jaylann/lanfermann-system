import type { useRender } from "@base-ui/react/use-render";
import { type ComponentProps, type ReactNode, useId } from "react";

import { buttonVariants } from "@/components/button/button-variants";
import { ChevronLeftGlyph, ChevronRightGlyph } from "@/internal/glyphs";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";
import { Localized } from "@/locale/localized";

export type CursorPagerProps = Omit<ComponentProps<"nav">, "children"> & {
  /**
   * Where the first page of the list is. Give it while a later page shows; on the first page
   * leave it out.
   */
  firstHref?: string;
  /**
   * Where the next page is, with the token the provider gave for it. Leave it out on the last
   * page, for which the provider gives none.
   */
  nextHref?: string;
  /**
   * A router's link in place of the `<a>`, for both links: `render={<NextLink href="" />}`. Each
   * link puts its own address (`firstHref`, `nextHref`) over the element's.
   */
  render?: useRender.RenderProp;
  /** The words of the key back to the first page. Left out: „Erste Seite“. */
  firstLabel?: ReactNode;
  /** The words of the key on to the next page. Left out: „Nächste Seite“. */
  nextLabel?: ReactNode;
  /**
   * The name of the navigation for assistive tech. Left out, it is the word of the nearest
   * `LocaleProvider` („Seiten“ without one).
   */
  label?: string;
};

/**
 * The way through a list that a provider pages by a token rather than by number (Notion, a
 * queue of reports): back to the first page while a later one shows, and on to the next while
 * there is one. With neither address it draws nothing. It stands under the list, at its end:
 * two small keys with arrows, as a compact `Pagination` turns its pages, the way back first.
 * Where the pages are counted, use `Pagination`, which can say where a page stands.
 *
 * Keep the token in the address, so a page can be opened in a new tab and found again with the
 * Back button. Word the links for what the list holds where „Nächste Seite“ says too little
 * („Ältere Berichte“, „Zu den neuesten“).
 */
export function CursorPager({
  firstHref,
  nextHref,
  render,
  firstLabel,
  nextLabel,
  label,
  className,
  ...props
}: CursorPagerProps) {
  const wordId = useId();
  if (!firstHref && !nextHref) return null;
  // Named by the caller (`label`, or an attribute of its own): nothing is added.
  const named =
    label !== undefined ||
    props["aria-label"] !== undefined ||
    props["aria-labelledby"] !== undefined;
  // One `render` serves both links, so each link's address wins over the element's own.
  const link = (to: "first" | "next", href: string, words: ReactNode) =>
    renderAs(
      "a",
      render,
      {
        rel: to === "next" ? "next" : undefined,
        "data-slot": "cursor-pager-link",
        "data-to": to,
        // A link with a key's look, never `<a>` through `Button`: it keeps link semantics. The
        // recipe carries the 44px reach on a touch screen.
        className: buttonVariants({ variant: "secondary", size: "sm" }),
        // The arrow points the way it leads, before the words back and after the words on.
        children:
          to === "first" ? (
            <>
              <ChevronLeftGlyph />
              {words}
            </>
          ) : (
            <>
              {words}
              <ChevronRightGlyph />
            </>
          ),
      },
      { href },
    );
  return (
    <nav
      data-slot="cursor-pager"
      aria-label={label}
      aria-labelledby={named ? undefined : wordId}
      className={cn("flex items-center justify-end gap-2", className)}
      {...props}
    >
      {/* The table's word, hidden, as the navigation's name: an attribute cannot follow the
          provider from a server file, a text can. */}
      {!named && (
        <span id={wordId} hidden>
          <Localized ns="pagination" name="label" />
        </span>
      )}
      {firstHref
        ? link(
            "first",
            firstHref,
            firstLabel === undefined ? <Localized ns="pagination" name="first" /> : firstLabel,
          )
        : null}
      {nextHref
        ? link(
            "next",
            nextHref,
            nextLabel === undefined ? <Localized ns="pagination" name="next" /> : nextLabel,
          )
        : null}
    </nav>
  );
}
