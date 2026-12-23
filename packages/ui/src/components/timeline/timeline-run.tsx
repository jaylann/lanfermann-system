"use client";

import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible";
import { Children, type ComponentProps, type ReactNode } from "react";

import { disclosureChevron, disclosurePanel, disclosureUnfold } from "@/internal/disclosure";
import { ChevronRightGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

export type TimelineRunProps = Omit<ComponentProps<"li">, "children" | "onChange"> & {
  /** Its `TimelineItem`s, newest first. */
  children: ReactNode;
  /**
   * What is folded here and how many of them, true of all of them. By default „8 weitere ohne eigenes
   * Ergebnis“, by the number of its entries, and „8 ohne eigenes Ergebnis“ where the list begins with
   * them.
   */
  label?: ReactNode;
  /**
   * The time they lie in, after the label: „Jan. bis März“. Only for the last run of a list; between
   * two entries the days around it say it.
   */
  time?: ReactNode;
  /** Whether its entries show (controlled). */
  open?: boolean;
  /** Whether its entries show at first: where the page's address opens one of them. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * Entries of a `Timeline` that brought nothing of their own, folded between two that did into one
 * line that says how many they are and opens to all of them. So a year of fifty is read in one look
 * and nothing in it is lost: the browser's search finds what is folded, and opens it.
 *
 * Put every entry in one that has neither a figure nor one still to come. A run of one is that entry
 * itself, for one line that hides one line says less; a run of none is nothing.
 */
export function TimelineRun({
  children,
  label,
  time,
  open,
  defaultOpen,
  onOpenChange,
  className,
  ...props
}: TimelineRunProps) {
  const words = useLocale().messages.timeline;
  const entries = Children.toArray(children);
  if (entries.length < 2) return <>{entries}</>;
  const chevron = (
    <ChevronRightGlyph
      data-slot="timeline-run-chevron"
      className={cn(
        disclosureChevron,
        "ms-1 inline-block align-[-0.15em] [--lean:var(--motion-lean)_0] group-data-panel-open:rotate-90 group-data-panel-open:[--lean:0_var(--motion-lean)]",
      )}
    />
  );
  return (
    <li data-slot="timeline-run" className={cn("group/run timeline-run", className)} {...props}>
      <CollapsiblePrimitive.Root
        {...{ open, defaultOpen }}
        onOpenChange={onOpenChange && ((next) => onOpenChange(next))}
      >
        {/* It stands under the names of the others. Where there are none, on the list's edge. */}
        <div className="flex pt-1 pb-(--timeline-run-foot,0.75rem) not-group-only/run:ps-[calc(var(--rail-start,0px)+var(--rail-lead)+var(--timeline-gap,0.75rem))]">
          <CollapsiblePrimitive.Trigger
            data-slot="timeline-run-trigger"
            className={cn(
              // The padding is room for the focus outline, and the margin takes it back.
              "group touch-target relative -mx-1.5 rounded-md px-1.5 py-0.5 text-start text-sm leading-5 text-fg-muted transition-colors spring-snap hover:text-fg",
              "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
            )}
          >
            {label ?? (
              <>
                {/* There are no „others“ where the list begins with them. */}
                <span className="group-first/run:hidden">{words.run(entries.length)}</span>
                <span className="hidden group-first/run:inline">
                  {words.runFirst(entries.length)}
                </span>
              </>
            )}
            {time !== undefined && ", "}
            {/* The chevron never starts a line alone: it keeps to the time, or to the last word. */}
            <span className="whitespace-nowrap">
              {time ?? <span aria-hidden>&#8288;</span>}
              {chevron}
            </span>
          </CollapsiblePrimitive.Trigger>
        </div>
        <CollapsiblePrimitive.Panel
          data-slot="timeline-run-panel"
          hiddenUntilFound
          className={cn("h-(--collapsible-panel-height)", disclosurePanel, disclosureUnfold)}
        >
          <ol>{entries}</ol>
        </CollapsiblePrimitive.Panel>
      </CollapsiblePrimitive.Root>
    </li>
  );
}
