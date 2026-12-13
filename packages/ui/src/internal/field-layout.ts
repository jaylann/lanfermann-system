/**
 * How a field of a form that is one part (`SelectField`, `TextField`) sets its label beside its
 * control.
 *
 * - `stacked`: the label above, the control as wide as the field. For a form that is read from
 *   top to bottom.
 * - `inline`: one row, the label at the start and the control at the end at a width of its own
 *   (10rem unless the caller gives another), as in a list of settings or the few choices of a
 *   triage. Help and error stay under the row, as wide as the field.
 *
 * A row too narrow for the label on one line beside the control puts the control under the
 * label, at the start: the label is never squeezed below the width it takes on one line while
 * the control stands beside it. No `"use client"`: class names only, for a server-safe part.
 */
export type FieldLayout = "stacked" | "inline";

/** The row of an inline field. It wraps, so a phone puts the control under the label. */
export const inlineFieldRow = "flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5";

/**
 * The label in that row: it takes what the control leaves. `flex-auto`, not `flex-1`: its basis
 * is the width of its text on one line, which is what decides whether the control still fits
 * beside it. A `flex-1` label (basis 0) would be squeezed instead of letting the row wrap.
 */
export const inlineFieldLabel = "min-w-0 flex-auto";

/**
 * The control in that row: 10rem by default, never wider than the field. `min-w-0` lifts the
 * floor a control may bring (a select's trigger is at least 10rem), so a caller's narrower width
 * holds and a long value is cut inside the control instead of pushing the row wider than its
 * field.
 */
export const inlineFieldControl = "w-40 min-w-0 max-w-full";

/**
 * The public row (`FieldRow`), for a field composed from `Field` and its parts: the same row,
 * label and control as above, set from the row since it does not own its children. The label is
 * the child marked `field-label`; the control is any other child that is seen (not the label's
 * hidden „Optional.“, nor the hidden input Base UI puts after a number field or a switch), at
 * `--field-control` (10rem), which the caller changes on the row. A control of a size of its own
 * (a `Switch`, a `Checkbox`) keeps it. The width beats the control's own (an `Input` is
 * `w-full`), which is why it is a variable and not a class on the control. A `Switch` keeps its
 * own size, as a `Checkbox` does, and such a row does not wrap: the label wraps beside it instead.
 */
export const fieldRow = [
  inlineFieldRow,
  "[--field-control:10rem]",
  "*:data-[slot=field-label]:min-w-0 *:data-[slot=field-label]:flex-auto",
  "[&>:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]:w-(--field-control)",
  "[&>:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]:min-w-0",
  "[&>:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]:max-w-full",
  "has-[>[data-slot=switch]]:flex-nowrap has-[>[data-slot=checkbox]]:flex-nowrap",
].join(" ");
