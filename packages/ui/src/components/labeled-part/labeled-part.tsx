import { type ComponentProps, type ReactNode, useId } from "react";

import { Heading } from "@/components/heading/heading";
import { Muted } from "@/components/text/text";
import { drawn } from "@/internal/drawn";
import { cn } from "@/lib/cn";

export type LabeledPartProps = Omit<ComponentProps<"section">, "title"> & {
  /** What the part holds, in a word or two: „Verfügbarkeit“, „Letzte Ereignisse“. No full stop. */
  title: ReactNode;
  /**
   * How many the part holds, already formatted („12“, „1.204“), at the end of the label's row.
   * It is read after the label; where a bare number would not say what it counts, give it its
   * word („12 offen“).
   */
  count?: ReactNode;
  /**
   * The label's level in the page's outline: 3 (the default) under a pane's or a card's title,
   * 4 under a level 3 one. It sets the tag; the label looks the same at every level.
   */
  level?: 2 | 3 | 4;
};

/**
 * One part of a pane or a card under its label: the uptime of a check, the latest events, the
 * facts. The label is a small heading with, at the end of its row, how many the part holds
 * (`count`); what the part shows goes inside, 12px under it. It is a `<section>` named by its
 * heading, so assistive tech can go from part to part and hears the label once.
 *
 * The parts of a pane stand in one column with room between them. For a part of a page, under a
 * title of the page's scale, use `Section`. Server-safe.
 */
export function LabeledPart({
  title,
  count,
  level = 3,
  className,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: LabeledPartProps) {
  const headingId = useId();
  const heading = (
    <Heading id={headingId} level={level} size="label" data-slot="labeled-part-title">
      {title}
    </Heading>
  );
  return (
    <section
      data-slot="labeled-part"
      className={cn("flex flex-col gap-3", className)}
      {...props}
      // After the spread, so no other prop can drop the name: the heading names the part unless
      // the caller names it with a label or a reference of its own.
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? (ariaLabel === undefined ? headingId : undefined)}
    >
      {drawn(count) ? (
        <div data-slot="labeled-part-bar" className="flex items-baseline justify-between gap-3">
          {heading}
          <Muted data-slot="labeled-part-count">{count}</Muted>
        </div>
      ) : (
        heading
      )}
      {children}
    </section>
  );
}
