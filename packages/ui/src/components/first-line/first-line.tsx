import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

/** The sizes of `Text`, as `FirstLine` names the text it stands beside. */
const sizeClass = { xs: "text-xs", sm: "text-sm", base: "text-base", lg: "text-lg" } as const;

export type FirstLineProps = ComponentProps<"span"> & {
  /**
   * The size of the text it stands beside, as `Text` names it, so it is one line of that text
   * high. Leave it out inside a heading or a text: there it takes the line it stands in.
   */
  size?: "xs" | "sm" | "base" | "lg";
};

/**
 * Stands a mark (a status symbol, a row's keys) on the first line of a text that may wrap:
 * centred on that line and one line of the text high, so a headline or a name that runs onto a
 * second line keeps its mark beside the first, not halfway down the block. Banners and
 * accordions stand their symbols the same way.
 *
 * Put it in a row with `items-start`, before or after the text: inside a `Heading` or a `Text`
 * made a row (`className="flex items-start gap-3"`) it takes their line; beside one, give it
 * that text's `size`. A key taller than the line stands out of it a little above and below
 * rather than pushing the row down. Small keys side by side keep each its own press on a touch
 * screen: their targets lie under their faces (`touch-row`, touch.css).
 *
 * Server-safe.
 */
export function FirstLine({ size, className, ...props }: FirstLineProps) {
  return (
    <span
      data-slot="first-line"
      className={cn(
        "touch-row flex h-lh shrink-0 items-center",
        size !== undefined && sizeClass[size],
        className,
      )}
      {...props}
    />
  );
}
