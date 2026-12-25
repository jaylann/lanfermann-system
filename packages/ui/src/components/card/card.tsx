import type { ComponentProps, ReactNode } from "react";

import { Spinner } from "@/components/spinner/spinner";
import { ActionArrow } from "@/internal/arrow";
import { drawn } from "@/internal/drawn";
import { cn } from "@/lib/cn";

type DivProps = ComponentProps<"div">;

/**
 * A softly raised sheet. It holds one object you act on (a form you submit, a plan you choose,
 * an account), or, on an app's page, one block of it: the latest quotes, what happened lately,
 * the members of a team, each named by a `CardBar`, with its `Table` or list running to the
 * card's edges (Justin, 2026-11-19). The pages of a site and the docs are not chopped into
 * boxes: what is only read there stands on the ground under a rule (`Separator`).
 *
 * `variant="bevel"` (Fase) cuts the card like a fitting: a crisp edge, light along its top, a
 * lip along its foot and a short shadow, so it stands on the page as a machined part instead of
 * floating over it. For a card that is handled (a choice, a prompt to copy, a tile to open).
 * `variant="gloss"` (Glanz) is the same cut with a face that visibly shines and darkens toward
 * its foot, as Clerk's cards on a dark page. Both stay (Justin, 2026-11-20).
 *
 * A card with a page behind it carries a `CardLink`, and is then one large key: raised in a key's
 * face, lit under the pointer, down under a press. It notices the link by itself, and `variant` is
 * not read, nor a `bg-*` of its own. A card without one only holds something and looks as it always
 * did: a card that is only read has no pointer light, since the light says that it can be pressed.
 */
export function Card({
  variant = "default",
  className,
  ...props
}: DivProps & { variant?: "default" | "bevel" | "gloss" }) {
  return (
    <div
      data-slot="card"
      data-variant={variant}
      className={cn(
        "opening-card flex flex-col rounded-xl bg-surface",
        depthOf[variant],
        className,
      )}
      {...props}
    />
  );
}

const depthOf = { default: "depth-card", bevel: "depth-bevel", gloss: "depth-gloss" } as const;

export function CardHeader({ className, ...props }: DivProps) {
  return (
    <div
      data-slot="card-header"
      className={cn("flex flex-col gap-1 px-6 pt-6", className)}
      {...props}
    />
  );
}

/**
 * The bar across the top of a card that holds a list, a table or a feed: its name (a `Heading`
 * of `size="label"`) and, at the end, a way to all of it („Alle Angebote“) or one action. A
 * hairline under it; what follows runs to the card's edges, its text 20px in as the bar's is.
 */
export function CardBar({ className, ...props }: DivProps) {
  return (
    <div
      data-slot="card-bar"
      className={cn(
        "flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline px-5 py-2",
        className,
      )}
      {...props}
    />
  );
}

/** A sentence, like every title in the kit. */
export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return (
    <h3
      data-slot="card-title"
      className={cn("text-lg leading-snug font-semibold text-balance text-fg", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("text-fg-muted", className)} {...props} />;
}

export function CardContent({ className, ...props }: DivProps) {
  return <div data-slot="card-content" className={cn("px-6 py-5", className)} {...props} />;
}

/** The quiet strip at the bottom: secondary routes, legal lines, the state of a plan. */
export function CardFooter({ className, ...props }: DivProps) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center gap-3 rounded-b-xl border-t border-hairline bg-well px-6 py-3 text-sm text-fg-muted",
        className,
      )}
      {...props}
    />
  );
}

/**
 * A drawing or a photo on top of a card, to its edges, so the card itself has no padding: one box
 * follows the picture and holds the rest. Beside a title that says it already, the picture is
 * decoration (`alt=""`).
 */
export function CardPicture({ className, ...props }: DivProps) {
  return (
    <div
      data-slot="card-picture"
      className={cn("overflow-hidden rounded-t-[inherit] last:rounded-b-[inherit]", className)}
      {...props}
    />
  );
}

/**
 * The last line of a card that opens: a fact at its start („Sechs Abende im Herbst“), and at
 * its end the sign that it opens, a chevron that turns into an arrow under the pointer and into a
 * spinner while the page is on its way. It stands at the card's foot, so the signs of a row of
 * cards line up; beside two lines it stands on the first. In a card with a title only, the title
 * stands in it.
 */
export function CardOpens({ className, children, ...props }: DivProps) {
  return (
    <div
      data-slot="card-opens"
      className={cn("mt-auto flex items-start gap-3 text-sm leading-6 text-fg", className)}
      {...props}
    >
      <div data-slot="card-opens-text" className="min-w-0 flex-1 wrap-anywhere text-fg-muted">
        {children}
      </div>
      <CardSign />
    </div>
  );
}

export type CardRowProps = ComponentProps<"li"> & {
  /** A second fact, at the row's end: a date, an amount. Under the name where the card is narrow. */
  detail?: ReactNode;
};

/**
 * A row of a card (in a `<ul>`) that opens as a whole once a `CardLink` stands in it. It is a line
 * and no object, so it stays flat and takes a wash. Its name is the link; more on it can follow.
 * A row without a link keeps the place of the sign, so the details of all rows line up.
 */
export function CardRow({ detail, className, children, ...props }: CardRowProps) {
  return (
    <li
      data-slot="card-row"
      className={cn(
        "@container opening-row flex items-center gap-4 border-hairline px-5 py-2.5 text-control leading-6 text-fg not-last:border-b",
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-x-4 @md:flex-row @md:items-center">
        <div className="min-w-0 flex-1 text-pretty wrap-anywhere">{children}</div>
        {drawn(detail) && (
          <div data-slot="card-row-detail" className="text-sm wrap-anywhere text-fg-muted">
            {detail}
          </div>
        )}
      </div>
      <CardSign />
    </li>
  );
}

/** The mark that the card or the row opens. Unseen while there is no link in it. */
function CardSign() {
  return (
    <span
      data-slot="card-sign"
      aria-hidden
      className="grid h-6 w-4 shrink-0 place-items-center *:col-start-1 *:row-start-1"
    >
      <ActionArrow />
      <Spinner />
    </span>
  );
}
