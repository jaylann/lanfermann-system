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
  MenuSeparator,
  MenuTrigger,
} from "@/components/menu/menu";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { pictureColumn, Pictures } from "@/internal/list-pictures";
import { listItemIcon, listScroll } from "@/internal/popup";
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
   * section. With both given, the mark is drawn. Where logos and symbols should stand on one
   * plate, make every mark an `IconTile size="xs"` and give the `SectionSelect` `marks="tile"`.
   */
  mark?: ReactNode;
  /**
   * A second, quieter fact at the row's end, in the list only, never in the trigger: „neu“,
   * „vor 2 Tagen“, a count. Muted, with tabular digits, as a `Select`'s detail; the chosen row
   * then stands on the tint in place of the disc. Give every section of a list one or none, so
   * the chosen one is marked the same way whichever it is.
   */
  detail?: ReactNode;
  /** A section holds no sections: that is a `SectionGroup`. */
  sections?: never;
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
  // A group is not chosen and draws no picture, badge or detail: what only a section carries is
  // refused.
  value?: never;
  badge?: never;
  icon?: never;
  mark?: never;
  detail?: never;
}

/** One entry of `sections`: a section, or a group of them under a heading. */
export type SectionEntry<V extends string> = SectionOption<V> | SectionGroup<V>;

function isGroup<V extends string>(entry: SectionEntry<V>): entry is SectionGroup<V> {
  return "sections" in entry && Array.isArray(entry.sections);
}

/** A run of the list drawn as one radio group: a heading's sections, or sections without one. */
interface Run<V extends string> {
  label?: string;
  sections: SectionOption<V>[];
}

/** The list as runs: each group, and each stretch of sections between groups, in order. */
function runsOf<V extends string>(entries: readonly SectionEntry<V>[]): Run<V>[] {
  const runs: Run<V>[] = [];
  for (const entry of entries) {
    const last = runs.at(-1);
    if (!isGroup(entry)) {
      if (last && last.label === undefined) last.sections.push(entry);
      else runs.push({ sections: [entry] });
    } else if (entry.sections.length > 0) {
      // A group left empty (every section filtered away) draws no heading over nothing.
      runs.push({ label: entry.label, sections: [...entry.sections] });
    }
  }
  return runs;
}

/**
 * Brings the chosen row into the middle of a list that scrolls, once it opens: deep in a long
 * list it would otherwise stand out of sight. A frame late, so the sheet has its height from the
 * positioner. Not where the keyboard opened it: Base UI has then highlighted the first row (its
 * focus follows a frame later and scrolls the list back to it), and the list stays at the top
 * with it. A pointer opens it with no row highlighted.
 */
function showChosen(sheet: HTMLElement | null): (() => void) | undefined {
  if (!sheet) return undefined;
  const frame = requestAnimationFrame(() => {
    const row = sheet.querySelector<HTMLElement>("[data-checked]");
    const byKeyboard = sheet.querySelector("[data-highlighted]") !== null;
    if (!row || byKeyboard) return;
    sheet.scrollTop = row.offsetTop - (sheet.clientHeight - row.offsetHeight) / 2;
  });
  return () => cancelAnimationFrame(frame);
}

export interface SectionSelectProps<V extends string> {
  value: V;
  onValueChange: (value: V) => void;
  /**
   * The sections, in the order of the list. Group them under headings where there are kinds of
   * them (`{ label: "Dienste", sections: [...] }`); sections given before the groups stand at the
   * top without one. Put such sections first: one after a group reads as part of it. Each value
   * stands once in the whole list.
   */
  sections: readonly SectionEntry<V>[];
  /**
   * What the sections' `mark`s are, as `Select` takes it. `bare` (the default): a picture at the
   * symbol's size. `tile`: an `IconTile size="xs"` each, 22px, for a list where logos and
   * symbols stand on one plate. Each then gets a square of 22px, 4px apart, in the list and in
   * the trigger, and neither grows; a section with an `icon` instead keeps it at its own size in
   * the middle of such a square.
   */
  marks?: "bare" | "tile";
  /**
   * What it chooses among („Ansicht“, „Bereich“), for assistive tech. It names the list, and goes
   * unseen before the section in the trigger's name („Bereich: Kommentare 3“), so the name still
   * holds every word the trigger shows, the badge's too. A section in a group adds the group's
   * heading there („Bereich (Dienste): Anrufe aus“); the list keeps `label` alone.
   */
  label: string;
  /** The end of the card's bar it sits at. */
  corner?: "start" | "end";
  disabled?: boolean;
  /**
   * While the page for a new choice loads (a route change in a transition): the trigger says so
   * with `aria-busy` and stays usable, so another section can still be chosen. Screen readers
   * say little of it on a button: give the area being loaded `aria-busy` too.
   */
  busy?: boolean;
  /** Whether the list is open when it first shows. */
  defaultOpen?: boolean;
  /** Whether the page behind the open list is locked (the default), as `Menu`'s `modal`. */
  modal?: boolean;
  /**
   * Rows at the foot of the list, under a rule: an action beside the choices, as „Neue
   * Ansicht“ under a card's views. `MenuItem`s, each with a symbol where the sections have one.
   */
  footer?: ReactNode;
  /**
   * The trigger names the heading of the chosen section before it, muted: „Läufe / Alle“. For a
   * list whose sections repeat under each heading (the views of several databases), where the
   * section alone would not say which it is.
   */
  groupInTrigger?: boolean;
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
  marks = "bare",
  label,
  corner = "start",
  disabled = false,
  busy = false,
  defaultOpen,
  modal,
  footer,
  groupInTrigger = false,
  className,
}: SectionSelectProps<V>): ReactElement {
  const runs = runsOf(sections);
  const flat = runs.flatMap((run) => run.sections);
  const current = flat.find((section) => section.value === value) ?? flat[0];
  // The heading the chosen section stands under, if it has one: two sections of one name in two
  // groups („Anrufe aus“ under Dienste and under Integrationen) are told apart by it.
  const group = runs.find((run) => current && run.sections.includes(current))?.label;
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
            aria-busy={busy || undefined}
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
            `aria-label` would leave out the badge's words, which the name must hold as shown.
            A section under a heading takes the heading too („Bereich (Dienste): Anrufe aus“). */}
        <span className="sr-only">
          {group === undefined ? `${label}: ` : `${label} (${group}): `}
        </span>
        {atEnd ? chevron : null}
        {/* The heading, said in the hidden prefix above: here it is only seen. */}
        {groupInTrigger && group !== undefined ? (
          <span
            aria-hidden
            data-slot="section-select-trigger-group"
            className="flex shrink-0 items-center gap-1.5 text-fg-muted"
          >
            {group}
            <span>/</span>
          </span>
        ) : null}
        {/* Only the chosen section's own picture: the trigger keeps no column for the others. */}
        <Pictures
          mark={current?.mark}
          icon={current?.icon}
          column={0}
          size={14}
          tile={marks === "tile"}
          slot="section-select-trigger-pictures"
        />
        <span className="truncate">{current?.label}</span>
        {current?.badge}
        {atEnd ? null : chevron}
      </MenuTrigger>
      {/* A long list scrolls inside the sheet, group headings with their rows. */}
      <MenuContent
        ref={showChosen}
        align={atEnd ? "end" : "start"}
        aria-label={label}
        className={listScroll}
      >
        {/* One radio group per run, each with the current value: the chosen row is marked in
            whichever group holds it, and the list's keyboard order runs through them all. */}
        {runs.map((run, index) => (
          // The section the trigger shows is the one marked, also when `value` is none of them.
          <MenuRadioGroup key={index} value={current?.value ?? value} onValueChange={choose}>
            {run.label === undefined ? null : <MenuGroupLabel>{run.label}</MenuGroupLabel>}
            {run.sections.map((section) => (
              <MenuRadioItem
                key={section.value}
                value={section.value}
                // Typeahead goes by the words alone, not a badge's count or a tile's letter.
                label={section.label}
                detail={section.detail}
                closeOnClick
              >
                <Pictures
                  mark={section.mark}
                  icon={section.icon}
                  column={column}
                  size={16}
                  tile={marks === "tile"}
                  slot="section-select-item-pictures"
                  className={listItemIcon}
                />
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className="truncate">{section.label}</span>
                  {section.badge}
                </span>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        ))}
        {footer === undefined ? null : (
          <>
            <MenuSeparator />
            {footer}
          </>
        )}
      </MenuContent>
    </Menu>
  );
}
