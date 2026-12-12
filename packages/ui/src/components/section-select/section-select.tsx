"use client";

import type { ReactElement, ReactNode } from "react";

import { Button } from "@/components/button/button";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/components/menu/menu";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";

/** One section or view a `SectionSelect` switches to. */
export interface SectionOption<V extends string> {
  value: V;
  label: string;
  /** Beside the label, in the trigger and in the list: a count, or a `Badge` with a state. */
  badge?: ReactNode;
  /** Before the label, in the trigger and in the list: a view's symbol (grid, list). */
  icon?: IconSvgElement;
}

export interface SectionSelectProps<V extends string> {
  value: V;
  onValueChange: (value: V) => void;
  sections: readonly SectionOption<V>[];
  /**
   * What it chooses among („Ansicht“, „Bereich“), for assistive tech. It names the list, and goes
   * unseen before the section in the trigger's name („Bereich: Kommentare 3“), so the name still
   * holds every word the trigger shows, the badge's too.
   */
  label: string;
  /** The end of the card's bar it sits at. */
  corner?: "start" | "end";
  disabled?: boolean;
  /** Whether the list is open when it first shows. */
  defaultOpen?: boolean;
  /** Whether the page behind the open list is locked (the default), as `Menu`'s `modal`. */
  modal?: boolean;
  /** On the trigger. */
  className?: string;
}

/**
 * A nav for the sections or views of one card, sitting in a corner of its `CardBar`: the
 * current one as a quiet label (its symbol, its name, its badge and a small chevron, on no
 * ground of its own), which opens the list of every choice on a press. Use it where a row of
 * tabs or a `SegmentedControl` would crowd the bar: a heading that switches what the card
 * shows (Kommentare, Prüfungen, Änderungen), or the views beside a heading (Raster, Liste).
 * Name each section with a noun, as a tab would be named; `label` says what they are together.
 *
 * `corner` says which end of the bar it sits at. The chevron goes on the side of the label away
 * from that edge (after the label at the start, before it at the end), the label lines up with
 * the bar's padding at that edge, and the list opens aligned to it, so it grows into the card.
 * The chevron turns while the list is open.
 */
export function SectionSelect<V extends string>({
  value,
  onValueChange,
  sections,
  label,
  corner = "start",
  disabled = false,
  defaultOpen,
  modal,
  className,
}: SectionSelectProps<V>): ReactElement {
  const current = sections.find((section) => section.value === value) ?? sections[0];
  const atEnd = corner === "end";
  const chevron = (
    <ChevronDownGlyph
      data-slot="section-select-chevron"
      className="text-fg-muted transition-[rotate] spring-seat group-data-disabled:text-on-disabled group-data-popup-open:rotate-180 motion-reduce:transition-none"
    />
  );
  return (
    <Menu defaultOpen={defaultOpen} modal={modal}>
      <MenuTrigger
        disabled={disabled}
        render={
          <Button
            data-slot="section-select-trigger"
            data-corner={corner}
            variant="quiet"
            size="sm"
            // The label's first ink stands where the bar's padding ends: the button's own padding
            // reaches out over it.
            className={cn(
              "group min-w-0 font-medium",
              atEnd ? "-me-(--control-pad-sm)" : "-ms-(--control-pad-sm)",
              className,
            )}
          />
        }
      >
        {/* Named from its content, with `label` unseen before it („Bereich: Kommentare 3“): an
            `aria-label` would leave out the badge's words, which the name must hold as shown. */}
        <span className="sr-only">{`${label}: `}</span>
        {atEnd ? chevron : null}
        {current?.icon ? <Icon icon={current.icon} size={14} /> : null}
        <span className="truncate">{current?.label}</span>
        {current?.badge}
        {atEnd ? null : chevron}
      </MenuTrigger>
      <MenuContent align={atEnd ? "end" : "start"} aria-label={label}>
        <MenuRadioGroup
          value={value}
          onValueChange={(next: unknown) => {
            const section = sections.find((each) => each.value === next);
            if (section) onValueChange(section.value);
          }}
        >
          {sections.map((section) => (
            <MenuRadioItem
              key={section.value}
              value={section.value}
              icon={section.icon}
              closeOnClick
            >
              <span className="flex min-w-0 flex-1 items-center gap-1.5">
                <span className="truncate">{section.label}</span>
                {section.badge}
              </span>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}
