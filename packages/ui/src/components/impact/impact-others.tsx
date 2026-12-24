"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import type { ReactNode } from "react";

import { disclosurePanel, disclosureUnfold } from "@/internal/disclosure";
import { cn } from "@/lib/cn";

import type { ImpactResult, PlacedEvent } from "./impact";
import { Count, KindList, type View } from "./impact-parts";

const RESULTS = ["chance", "shared", "measuring", "unknown"] as const satisfies ImpactResult[];

/** One line that says how many, and opens to them in its place. */
export function Folded({
  slot,
  line,
  found = false,
  className,
  children,
}: {
  slot: string;
  /** A `Count`, and what it counts. */
  line: ReactNode;
  /** The browser's search finds what is folded in it, which is then in the page all the time. */
  found?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Collapsible.Root data-slot={slot} className={className}>
      <Collapsible.Trigger
        data-slot={`${slot}-trigger`}
        className={cn(
          // The padding is room for the focus outline, and the margin takes it back; not at its end,
          // where a line as wide as the figure would reach out over it, and over a phone's page.
          "group touch-target relative -my-1 -ms-1 flex items-start gap-2.5 rounded-xl p-1 text-start text-sm text-fg-muted transition-colors spring-snap hover:text-fg-body",
          "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
        )}
      >
        {line}
      </Collapsible.Trigger>
      <Collapsible.Panel
        data-slot={`${slot}-panel`}
        hiddenUntilFound={found}
        // It clips: the padding is room for the focus outline and the shadow of what begins its rows.
        className={cn(
          "-ms-1 h-(--collapsible-panel-height) ps-1",
          disclosurePanel,
          disclosureUnfold,
        )}
      >
        <div className="pt-4 pb-1">{children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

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
    <Folded
      slot="impact-others"
      found
      className={className}
      line={
        <>
          <Count count={events.length} lit={active !== null} />
          <span className="pt-0.5 leading-5 text-pretty">
            <span className="text-fg-body">
              {(alone ? words.events : words.others)(events.length)}:
            </span>{" "}
            {parts.join(", ")}
          </span>
        </>
      }
    >
      <KindList
        view={view}
        events={events}
        active={active}
        className="@xl/impact:columns-2 @4xl/impact:columns-3"
      />
    </Folded>
  );
}
