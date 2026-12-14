"use client";

import type { ReactElement, ReactNode } from "react";

import { Button } from "@/components/button/button";
import type { IconSvgElement } from "@/components/icon/icon";
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/components/menu/menu";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { pictureColumn, Pictures } from "@/internal/list-pictures";
import { cn } from "@/lib/cn";

/** One section or view a `SectionSelect` switches to. */
export interface SectionOption<V extends string> {
  value: V;
  label: string;
  /** Beside the label, in the trigger and in the list: a count, or a `Badge` with a state. */
  badge?: ReactNode;
  /** Before the label, in the trigger and in the list: a view's symbol (grid, list). */
  icon?: IconSvgElement;
  /**
   * Or a picture of its own in place of the symbol: a service's logo chip in its own colours, a
   * coloured tile. It is centred in a square of the symbol's size (16px in the list, 14px in the
   * trigger), so draw it to fill that square (`size-full`); several stand side by side as an
   * array. The pictures of a list keep a column as wide as the most any section carries, so
   * every label starts in one line, beside symbols too. Decoration: the label names the
   * section. With both given, the mark is drawn.
   */
  mark?: ReactNode;
}

/**
 * Sections that belong together, under a heading in the list („Dienste“, „Integrationen“). The
 * trigger shows only the section; the heading is not chosen, and the arrows and typeahead run
 * on across it.
 */
export interface SectionGroup<V extends string> {
  /** The heading over the group's sections in the list: a plural noun. */
  label: string;
  sections: readonly SectionOption<V>[];
}

/** One entry of `sections`: a section, or a group of them under a heading. */
export type SectionEntry<V extends string> = SectionOption<V> | SectionGroup<V>;

function isGroup<V extends string>(entry: SectionEntry<V>): entry is SectionGroup<V> {
  return "sections" in entry;
}

/** A run of the list drawn as one radio group: a heading's sections, or sections without one. */
interface Run<V extends string> {
  label?: string;
  sections: readonly SectionOption<V>[];
}

/** The list as runs: each group, and each stretch of sections between groups, in order. */
function runsOf<V extends string>(entries: readonly SectionEntry<V>[]): Run<V>[] {
  const runs: Run<V>[] = [];
  for (const entry of entries) {
    if (isGroup(entry)) {
      runs.push({ label: entry.label, sections: entry.sections });
      continue;
    }
    const last = runs.at(-1);
    if (last && last.label === undefined) {
      runs[runs.length - 1] = { sections: [...last.sections, entry] };
    } else {
      runs.push({ sections: [entry] });
    }
  }
  return runs;
}

export interface SectionSelectProps<V extends string> {
  value: V;
  onValueChange: (value: V) => void;
  /**
   * The sections, in the order of the list. Group them under headings where there are kinds of
   * them (`{ label: "Dienste", sections: [...] }`); sections given before the groups stand at the
   * top without one.
   */
  sections: readonly SectionEntry<V>[];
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
 *
 * Where the sections are of kinds (services and integrations), group them under headings; where
 * they carry pictures (symbols, logos), every label in the list starts in one line.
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
  const flat = sections.flatMap((entry) => (isGroup(entry) ? entry.sections : [entry]));
  const current = flat.find((section) => section.value === value) ?? flat[0];
  const column = pictureColumn(flat);
  const choose = (next: unknown) => {
    const section = flat.find((each) => each.value === next);
    if (section) onValueChange(section.value);
  };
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
        {/* Only the chosen section's own picture: the trigger keeps no column for the others. */}
        <Pictures
          mark={current?.mark}
          icon={current?.icon}
          column={0}
          size={14}
          slot="section-select-trigger-pictures"
        />
        <span className="truncate">{current?.label}</span>
        {current?.badge}
        {atEnd ? null : chevron}
      </MenuTrigger>
      <MenuContent align={atEnd ? "end" : "start"} aria-label={label}>
        {/* One radio group per run, each with the current value: the chosen row is marked in
            whichever group holds it, and the list's keyboard order runs through them all. */}
        {runsOf(sections).map((run, index) => (
          <MenuRadioGroup key={index} value={value} onValueChange={choose}>
            {run.label === undefined ? null : <MenuGroupLabel>{run.label}</MenuGroupLabel>}
            {run.sections.map((section) => (
              <MenuRadioItem
                key={section.value}
                value={section.value}
                // Typeahead goes by the words alone, not a badge's count or a tile's letter.
                label={section.label}
                closeOnClick
              >
                <Pictures
                  mark={section.mark}
                  icon={section.icon}
                  column={column}
                  size={16}
                  slot="section-select-item-pictures"
                  // As a menu row's symbol: muted, darkening with the row's highlight.
                  className="text-fg-muted group-data-disabled:text-on-disabled group-data-highlighted:text-fg"
                />
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className="truncate">{section.label}</span>
                  {section.badge}
                </span>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        ))}
      </MenuContent>
    </Menu>
  );
}
