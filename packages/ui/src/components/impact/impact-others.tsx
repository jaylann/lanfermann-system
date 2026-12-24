"use client";

import { Collapsible } from "@base-ui/react/collapsible";

import { disclosurePanel, disclosureUnfold } from "@/internal/disclosure";
import { cn } from "@/lib/cn";

import type { ImpactResult, PlacedEvent } from "./impact";
import { Count, KindList, type View } from "./impact-parts";

const RESULTS = ["chance", "shared", "measuring", "unknown"] as const satisfies ImpactResult[];

/**
 * What became of the events that moved nothing, as one line with their sum, and the way to each of
 * them: it opens in place, and the browser's search finds what is folded in it.
 */
export function Others({
  view,
  events = view.impact.others,
  active,
  alone,
  className,
}: {
  view: View;
  /** Those of them that the drawing does not show. */
  events?: readonly PlacedEvent[];
  /** The one of them that is lit from outside. */
  active: number | null;
  /** Nothing moved it, so there are no „others“: they are all there is. */
  alone: boolean;
  className?: string;
}) {
  if (events.length === 0) return null;
  const { words } = view;
  const parts = RESULTS.flatMap((result) => {
    const count = events.filter((event) => event.result === result).length;
    // A count stays on one line with what it counts.
    return count > 0 ? words[result](count).replace(" ", "\u00a0") : [];
  });
  return (
    <Collapsible.Root data-slot="impact-others" className={className}>
      <Collapsible.Trigger
        data-slot="impact-others-trigger"
        className={cn(
          // The padding is room for the focus outline, and the margin takes it back.
          "group touch-target relative -m-1 flex items-start gap-2.5 rounded-xl p-1 text-start text-sm text-fg-muted transition-colors spring-snap hover:text-fg-body",
          "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
        )}
      >
        <Count count={events.length} lit={active !== null} />
        <span className="pt-0.5 leading-5 text-pretty">
          <span className="text-fg-body">
            {(alone ? words.events : words.others)(events.length)}:
          </span>{" "}
          {parts.join(", ")}
        </span>
      </Collapsible.Trigger>
      <Collapsible.Panel
        data-slot="impact-others-panel"
        hiddenUntilFound
        className={cn("h-(--collapsible-panel-height)", disclosurePanel, disclosureUnfold)}
      >
        {/* The panel clips: the padding is room for the focus outline of what stands in it. */}
        <div className="-mx-1 px-1 pt-4 pb-1">
          <KindList
            view={view}
            events={events}
            active={active}
            className="@xl/impact:columns-2 @4xl/impact:columns-3"
          />
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
