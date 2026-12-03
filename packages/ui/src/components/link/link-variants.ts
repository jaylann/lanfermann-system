import { cva, type VariantProps } from "class-variance-authority";

/**
 * The look of a text link as class names. It lives outside the component so a router's own link
 * can wear it without being wrapped:
 *
 *   <NextLink href="/angebote" className={linkVariants()}>Alle Angebote</NextLink>
 *
 * A link in text is underlined as well as coloured: colour alone never says "this is a link".
 * The one exception is a row's name (`row`), where the list around it says it.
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
         */
        row: "inline-block max-w-full truncate align-top text-fg decoration-transparent hover:decoration-current focus-visible:decoration-current",
      },
    },
    defaultVariants: { variant: "accent" },
  },
);

export type LinkVariants = VariantProps<typeof linkVariants>;
