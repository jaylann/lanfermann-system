import { linkVariants } from "@/components/link/link-variants";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";

import type { FunnelStep } from "./funnel-steps";

/** A name in a river, and where it leads. */
export type Linked = Pick<FunnelStep, "name" | "href" | "render">;

/** The name of a step, a door or a loss, or the link it is. */
export const RiverName = ({ of }: { of: Linked }) =>
  of.href === undefined && of.render === undefined
    ? of.name
    : renderAs("a", of.render, {
        href: of.href,
        className: cn(
          linkVariants({ variant: "row" }),
          "overflow-visible whitespace-normal text-inherit hover:text-fg",
        ),
        children: of.name,
      });
