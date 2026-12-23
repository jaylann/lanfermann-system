import { cva, type VariantProps } from "class-variance-authority";

/**
 * The look of a text link as class names. It lives outside the component so a router's own link
 * can wear it without being wrapped:
 *
 *   <NextLink href="/angebote" className={linkVariants()}>Alle Angebote</NextLink>
 *
 * A link in text is underlined as well as coloured: colour alone never says "this is a link".
 * The exceptions are a row's name (`row`) and an entry's (`title`), where the list around it says it.
 */
export const linkVariants = cva(
  [
    "rounded-xs underline decoration-1 underline-offset-[0.25em]",
    "transition-colors spring-snap",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  ],
  {
    variants: {
      variant: {
        /** Indigo: the link in running text, in a form, at the end of a card. */
        accent: "font-medium text-accent hover:text-accent-hover active:text-accent-pressed",
        /**
         * The colour and weight of the text around it, for a link inside muted text (a helper
         * line, a legal line) where Indigo would shout. It darkens to the text colour on hover.
         */
        quiet: "text-inherit hover:text-fg",
        /**
         * A row's name in a list or a table, the link that opens the row (a customer, a deck, a
         * slug): in the text colour, and underlined only under the pointer or the keyboard, so a
         * column of links stays calm. The underline fades in as a breadcrumb's does. It keeps to
         * one line, as wide as its words, and is cut with an ellipsis where its cell ends: in a
         * table, give that cell `w-full max-w-0`. The row's own type (`font-medium`,
         * `font-mono`) comes as a class.
         *
         * For a link inside the app. The cut clips everything in the link, so the arrow of an
         * `external` link is cut away with a long name.
         *
         * On a touch screen it reaches 12px further up and down for the finger, 44px around a
         * line of small text: padding inside the cut (a `touch-target` would be cut away), and
         * a negative margin of the same size keeps the line and the row as high as before. It is
         * a target all the same, so it goes by the targets' size (touch.css).
         */
        row: "inline-block max-w-full truncate align-top text-fg decoration-transparent hover:decoration-current focus-visible:decoration-current pointer-coarse:-my-[min(0.75rem,var(--touch-target-size,0.75rem))] pointer-coarse:py-[min(0.75rem,var(--touch-target-size,0.75rem))]",
        /**
         * The name of an entry that stands over what is said about it, the link that opens it (what
         * was done, in a `Timeline`): in the colour and the weight of the entry, and underlined only
         * under the pointer or the keyboard. It runs on as text does and is never cut.
         *
         * On a touch screen it reaches 10px further up and down for the finger, 44px around its line,
         * and moves nothing.
         */
        title:
          "wrap-anywhere hyphens-auto text-inherit decoration-transparent [hyphenate-limit-chars:14_5_5] hover:text-fg hover:decoration-current focus-visible:decoration-current pointer-coarse:py-[min(0.625rem,var(--touch-target-size,0.625rem))]",
      },
    },
    defaultVariants: { variant: "accent" },
  },
);

export type LinkVariants = VariantProps<typeof linkVariants>;
