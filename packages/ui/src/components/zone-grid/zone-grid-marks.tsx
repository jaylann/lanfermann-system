import type { CSSProperties } from "react";

import { cn } from "@/lib/cn";

import type { ZoneLook } from "./zones";

/** The mark of an entry that has something to do: the accent, lit. */
export function Dot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      data-slot="zone-grid-dot"
      className={cn(
        "size-1.5 shrink-0 rounded-full bg-accent forced-colors:bg-[Highlight]",
        className,
      )}
    />
  );
}

/** What is reached nowhere. Never for what nobody knows: that is a question mark. */
export const Dash = () => <span className="text-fg-muted">–</span>;

/**
 * The strength of a cell, and of its square in the legend. In forced colours every fill is gone:
 * there a zone is told by the weight of its edge, the better the heavier, and one in which nothing
 * is reached has no edge, only its dash.
 */
export const zoneFace =
  "bg-(--zone-fill) text-(--lf-on-zone) forced-colors:border-(length:--zone-edge) forced-colors:border-[CanvasText]";
export const zoneStyle = ({ fill, edge }: ZoneLook) =>
  ({ "--zone-fill": fill, "--zone-edge": `${edge}px` }) as CSSProperties;
