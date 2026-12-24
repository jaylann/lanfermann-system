"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { useRender } from "@base-ui/react/use-render";
import type { ComponentProps, MouseEvent, PointerEvent } from "react";

import { linkVariants } from "@/components/link/link-variants";
import { followPointer } from "@/internal/choice-card";
import { withKey } from "@/internal/link-click";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";

export type CardLinkProps = ComponentProps<"a"> & {
  /** A router's link in place of the `<a>`: `render={<Link href="/kurse/stuehle" />}`. */
  render?: useRender.RenderProp;
  /**
   * The page is on its way: the card stays down with a spinner in the arrow's place, and a second
   * press does nothing. What only answers inside the link (Next's `useLinkStatus`) says the same
   * with `aria-busy` on an element in it.
   */
  loading?: boolean;
};

/**
 * The link that makes a `Card` or a `CardRow` open as a whole. Put it round the words of the title,
 * inside the heading: they are the link's name, and its area is the whole card, so a press anywhere
 * follows it, and a new tab, copying the address and a screen reader's list of links work as at any
 * link. Any other key or link in the card lies over that area and keeps its own hover, press and
 * focus. A box in it that scrolls or is dragged needs a `tabIndex` for that, or the pointer goes
 * through it to the link.
 *
 * One card, one `CardLink`. A card whose rows open, or which holds cards that open, is no key: a
 * `CardLink` in its own title is there an underlined link.
 *
 * Name the thing the page is about („Stühle flechten mit Binsen“), never „Mehr erfahren“. No
 * positioned box (`relative`) may stand between the link and its card, or the area ends there.
 */
export function CardLink({ render, loading = false, className, ...props }: CardLinkProps) {
  return renderAs(
    "a",
    render,
    {
      ...mergeProps<"a">({ onPointerMove: lightCard }, props),
      "data-slot": "card-link",
      "aria-busy": loading || props["aria-busy"],
      // In a card that opens the card is what looks pressable, and the underline goes (opening-card.css).
      className: cn(linkVariants({ variant: "quiet" }), className),
    },
    // Over the caller's handler and the one of the `render` element.
    loading ? { onClick: holdPress } : undefined,
  );
}

/** The link covers its card, so it hears every move over it. A row has no light. */
function lightCard(event: PointerEvent<HTMLElement>) {
  const nearest = event.currentTarget.closest<HTMLElement>(
    "[data-slot='card'], [data-slot='card-row']",
  );
  if (nearest?.dataset.slot === "card") followPointer(event, nearest);
}

/** Its page is already on the way. With a modifier key it still opens in a tab of its own. */
function holdPress(event: MouseEvent<HTMLElement>) {
  if (!withKey(event)) event.preventDefault();
}
