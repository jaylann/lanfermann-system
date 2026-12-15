import type { ReactNode } from "react";

import { Localized } from "@/locale/localized";

/**
 * A label's text with the quiet „Optional“ beside it, for a field (`FieldLabel optional`) or a
 * group (`FieldsetLegend optional`) that may be left empty. The mark is hidden from assistive
 * tech, so the field is named by its label alone; the part that draws it adds „Optional.“
 * (`OptionalNoteWords`) to what is read with the field's help instead. A plain word in the
 * muted text colour and regular weight, at the label's size, 8px after the text (Justin,
 * 2026-12-15). It stands inside the label, so a press on it focuses the field. It runs on after
 * the label's last word as a word does, and goes to the next line whole when it does not fit:
 * in a box of its own beside a label that wraps, it would stand at the box's far edge, away
 * from the words.
 */
export function OptionalMark({ children }: { children: ReactNode }) {
  return (
    <span data-slot="optional-label">
      {children}
      {/* The 8px before the mark, as a space: a line may break there, and a space at a line's
          end is dropped, so the mark starts the next line without an indent. Its own width is
          0 (font size 0) and the word spacing makes it exactly 8px. A margin on the mark would
          glue it to the last word, or indent it where it starts a line. */}
      <span data-slot="optional-gap" className="text-[0px] leading-0 [word-spacing:0.5rem]">
        {" "}
      </span>
      <span
        aria-hidden
        data-slot="optional-mark"
        // Steps back with its label in a disabled field, as the label does.
        className="font-normal whitespace-nowrap text-fg-muted in-data-disabled:text-on-disabled"
      >
        <Localized ns="field" name="optional" />
      </span>
    </span>
  );
}

/** „Optional.“, the words assistive tech hears in place of the mark it skips. */
export function OptionalNoteWords() {
  return <Localized ns="field" name="optionalNote" />;
}
