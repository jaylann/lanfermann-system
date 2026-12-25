import type { ComponentProps } from "react";

import { LineGlue } from "@/internal/line-glue";
import { cn } from "@/lib/cn";
import { Localized } from "@/locale/localized";

import { type LinkVariants, linkVariants } from "./link-variants";

export type LinkProps = ComponentProps<"a"> &
  LinkVariants & {
    /**
     * The link leaves the site (another site, a provider's dashboard, a repository): it opens in
     * a new tab without handing on where it came from, an arrow that points out stands after its
     * last word, and assistive tech hears that a new tab opens. `target` and `rel` still win.
     *
     * End the link's words without a space, or the arrow can start a line alone. Chromium does
     * not hyphenate the last word by itself (`hyphens: auto`, so `variant="title"` too), because
     * the arrow is held to it: write the places a long one may break as soft hyphens (`\u00ad`).
     */
    external?: boolean;
    /** What assistive tech hears after the link's words when it is `external`. */
    externalLabel?: string;
  };

/**
 * A text link: a plain `<a>`, Indigo and underlined. Word it as where it leads ("Alle Angebote
 * ansehen"), never "hier" or "mehr". For a link that should look like a button, style an `<a>`
 * with `buttonVariants()`; for a router's link component, use `linkVariants()`. A row's name in
 * a list is `variant="row"`: it is worded by the row itself (the customer, the deck). One that is
 * to be read in full, over what is said about it, is `variant="title"`.
 *
 * `external` is for a link that leaves the site. Name the place it leads to ("Repository auf
 * GitHub"); the arrow says that it leaves, the words say where to. The arrow stays on the line of
 * the last word. A link that ends in a box (a `Badge`, an icon) has no last word to hold it: keep
 * that link short and give it `className="whitespace-nowrap"`.
 */
export function Link({
  className,
  variant,
  external = false,
  externalLabel,
  children,
  ...props
}: LinkProps) {
  return (
    <a
      data-slot="link"
      data-variant={variant ?? "accent"}
      data-external={external ? "" : undefined}
      {...(external ? { target: "_blank", rel: "noreferrer" } : undefined)}
      className={cn(linkVariants({ variant }), className)}
      {...props}
    >
      {children}
      {external && (
        // An underline ends with the words, because none is drawn under an `<svg>`.
        <LineGlue data-slot="link-external">
          <ExternalArrow />
          <span className="sr-only">
            , {externalLabel ?? <Localized ns="link" name="external" />}
          </span>
        </LineGlue>
      )}
    </a>
  );
}

/**
 * The arrow that points out of the site, drawn like the glyphs (mitred joins, butt ends) and
 * sized by the text it follows. It is whole at rest, because here it is a fact about the link
 * and not an invitation; under the pointer or the keyboard it moves a pixel on its way out and
 * seats back (`seat`). Under reduced motion it stays where it is.
 *
 * Its box is a pixel narrower than the drawing's square and has that pixel as a margin (`slice`
 * keeps the drawing's size): so the box moves within the link, and Chromium, which draws the focus
 * outline around all that stands in it, draws one without a nick.
 */
function ExternalArrow() {
  return (
    <svg
      data-slot="link-external-arrow"
      viewBox="0 0 16 16"
      preserveAspectRatio="xMinYMin slice"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="miter"
      strokeLinecap="butt"
      aria-hidden
      className={[
        "ms-[0.12em] me-px inline-block h-[0.7em] w-[calc(0.7em-1px)] overflow-visible align-[0.04em]",
        "transition-[translate] spring-seat",
        "in-[a:hover,a:focus-visible]:translate-x-px in-[a:hover,a:focus-visible]:-translate-y-px in-[a:hover,a:focus-visible]:spring-snap",
        "motion-reduce:translate-none!",
      ].join(" ")}
    >
      <path d="M3.5 12.5 12 4" />
      <path d="M5.5 3.5H12.5V10.5" />
    </svg>
  );
}
