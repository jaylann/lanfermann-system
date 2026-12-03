import type { useRender } from "@base-ui/react/use-render";
import { cloneElement, type ComponentProps, isValidElement, type ReactNode, useId } from "react";

import { linkVariants } from "@/components/link/link-variants";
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
  /** The words of the link back to the first page. Left out: „Erste Seite“. */
  firstLabel?: ReactNode;
  /** The words of the link on to the next page. Left out: „Nächste Seite“. */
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
 * there is one. With neither address it draws nothing. It stands under the list, at its end.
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
  const link = (to: "first" | "next", href: string, words: ReactNode) =>
    renderAs("a", routed(render, href), {
      href,
      rel: to === "next" ? "next" : undefined,
      "data-slot": "cursor-pager-link",
      "data-to": to,
      // A text link stands alone here: on a touch screen it reaches 44px.
      className: cn(linkVariants(), "touch-target relative"),
      children: words,
    });
  return (
    <nav
      data-slot="cursor-pager"
      aria-label={label}
      aria-labelledby={named ? undefined : wordId}
      className={cn("flex items-baseline justify-end gap-x-4 text-sm", className)}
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

/**
 * The caller's router link for one address. One element serves both links, and when an element
 * is merged with a part's props its own win, so its `href` is replaced here first. A function
 * gets the address with the other props. An element still on its way as a lazy node (one a
 * Server Component handed through a client component, see `renderAs`) keeps its own `href`.
 */
function routed(
  render: useRender.RenderProp | undefined,
  href: string,
): useRender.RenderProp | undefined {
  return isValidElement<{ href?: string }>(render) ? cloneElement(render, { href }) : render;
}
