"use client";

import type { ComponentProps, ReactNode } from "react";

import { buttonVariants } from "@/components/button/button-variants";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/popover/popover";
import { drawn } from "@/internal/drawn";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";

import type { ZoneGridLead } from "./zone-grid";

/** Whether anything happens on a press: only then is a part raised. */
export const leadsSomewhere = ({ href, render, onPress, content }: ZoneGridLead) =>
  Boolean(href) || render !== undefined || onPress !== undefined || drawn(content);

/**
 * What a hand presses in a `ZoneGrid`: a fitting as small as a small button, a link where it leads
 * to a page, else a button, which opens a popover under the cell's name where there is something to
 * say. `about` is that name.
 */
export function ZoneGridKey({
  lead: { href, render, onPress, content },
  about,
  className,
  children,
  ...props
}: Omit<ComponentProps<"button">, "ref" | "type" | "onClick" | "content"> & {
  lead: ZoneGridLead;
  about: string;
  children: ReactNode;
}) {
  const face = {
    ...props,
    className: cn(
      buttonVariants({ variant: "secondary", size: "sm" }),
      "data-popup-open:bg-raised-pressed data-popup-open:depth-pressed",
      className,
    ),
    children,
  };
  if (drawn(content)) {
    return (
      <Popover onOpenChange={(open) => open && onPress?.()}>
        <PopoverTrigger {...face} />
        <PopoverContent data-slot="zone-grid-content">
          <PopoverTitle className="text-sm font-normal text-pretty text-fg-muted">
            {about}
          </PopoverTitle>
          {content}
        </PopoverContent>
      </Popover>
    );
  }
  const onClick = onPress && (() => onPress());
  // A router's link brings its own address, which an `href` without one would take away.
  if (href || render) return renderAs("a", render, { ...(href && { href }), onClick, ...face });
  return <button type="button" onClick={onClick} {...face} />;
}
