import type { ReactNode } from "react";

import { Badge } from "@/components/badge/badge";
import { Localized } from "@/locale/localized";

/**
 * A label's text with the quiet „Optional“ beside it, for a field (`FieldLabel optional`) or a
 * group (`FieldsetLegend optional`) that may be left empty. The mark is hidden from assistive
 * tech, so the field is named by its label alone; the part that draws it adds „Optional.“
 * (`OptionalNoteWords`) to what is read with the field's help instead. A neutral `Badge`, 8px
 * after the text and centred on its line, as the hub drew it first (hub#1195). The text keeps
 * its own box, so a long label wraps beside the mark instead of pushing it out.
 */
export function OptionalMark({ children }: { children: ReactNode }) {
  return (
    <span data-slot="optional-label" className="flex min-w-0 items-center gap-2">
      <span className="min-w-0">{children}</span>
      <Badge
        aria-hidden
        data-slot="optional-mark"
        // Steps back with its label in a disabled field, as the label does.
        className="in-data-disabled:text-on-disabled"
      >
        <Localized ns="field" name="optional" />
      </Badge>
    </span>
  );
}

/** „Optional.“, the words assistive tech hears in place of the mark it skips. */
export function OptionalNoteWords() {
  return <Localized ns="field" name="optionalNote" />;
}
