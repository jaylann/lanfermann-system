/**
 * How a field of a form that is one part (`SelectField`, `TextField`) sets its label beside its
 * control, and how the inline rows of one card keep one alignment.
 *
 * - `stacked`: the label above, the control as wide as the field. For a form that is read from
 *   top to bottom.
 * - `inline`: one row, the label at the start and the control at the end at a width of its own
 *   (10rem unless the caller gives another), as in a list of settings or the few choices of a
 *   triage. Help and error stay under the row, as wide as the field.
 *
 * A row on its own that is too narrow for the label on one line beside the control puts the
 * control under the label, at the start: the label is never squeezed below the width it takes
 * on one line while the control stands beside it. The rows of one card do not decide alone: in
 * a `FieldRowGroup` (`fieldRowGroup`) the group's width decides for all of them, so one row never
 * stacks while its neighbours stand beside their labels. The rows carry what they do in a group
 * as container-query variants on `field-rows`, which match nothing outside one.
 *
 * No `"use client"`: class names only, for a server-safe part.
 */
export type FieldLayout = "stacked" | "inline";

/**
 * The row of an inline field. Alone it wraps, so a phone puts the control under the label. In a
 * group at least 18rem wide it is a subgrid of the group's two columns, with the group's gap
 * between them; in a narrower one it stays the wrapping row and its label takes the whole line
 * (`inlineFieldLabel`), so the control goes under it in every row together.
 *
 * Only the row of a field the group holds directly becomes a subgrid (`[…>&]`): a subgrid needs a
 * grid as its parent, and one under a `Fieldset` or another box would fall back to a grid of no
 * columns, its label squeezed to nothing. Such a row stays the wrapping row and decides alone.
 */
export const inlineFieldRow = [
  "flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5",
  "@2xs/field-rows:[[data-slot=field-row-group]>[data-slot=field]>&]:grid",
  "@2xs/field-rows:[[data-slot=field-row-group]>[data-slot=field]>&]:grid-cols-subgrid",
].join(" ");

/**
 * The label in that row: it takes what the control leaves. `flex-auto`, not `flex-1`: its basis
 * is the width of its text on one line, which is what decides whether the control still fits
 * beside it. A `flex-1` label (basis 0) would be squeezed instead of letting the row wrap. In a
 * group it stands in the labels' column, or, where the group is narrow, on a line of its own.
 *
 * In a group a word too long for its line breaks where it must (`wrap-anywhere`), at a soft
 * hyphen of the copy (`\u00AD`) if it has one: otherwise one long compound would be the narrowest
 * the labels' column could get, and push the controls out of the card. It acts only on a word
 * that cannot fit; others wrap between words as before. Not `hyphens-auto`, which would also
 * hyphenate the ordinary words of a label that wraps, wherever the page says `lang="de"`.
 */
export const inlineFieldLabel = [
  "min-w-0 flex-auto @2xs/field-rows:col-start-1 @max-2xs/field-rows:basis-full",
  "@2xs/field-rows:wrap-anywhere @max-2xs/field-rows:wrap-anywhere",
].join(" ");

/**
 * The control in that row: 10rem by default, never wider than the field. `min-w-0` lifts the
 * floor a control may bring (a select's trigger is at least 10rem), so a caller's narrower width
 * holds and a long value is cut inside the control instead of pushing the row wider than its
 * field. In a group it stands at the end of the controls' column, at its own width or the
 * column's, whichever is narrower.
 */
export const inlineFieldControl =
  "w-40 min-w-0 max-w-full @2xs/field-rows:col-start-2 @2xs/field-rows:justify-self-end";

/**
 * The public row (`FieldRow`), for a field composed from `Field` and its parts: the same row,
 * label and control as above, set from the row since it does not own its children. The label is
 * the child marked `field-label`; the control is any other child that is seen (not the label's
 * hidden „Optional.“, nor the hidden input Base UI puts after a number field or a switch), at
 * `--field-control` (10rem), which the caller changes on the row. The width beats the control's
 * own (an `Input` is `w-full`), which is why it is a variable and not a class on the control. A
 * `Switch` or a `Checkbox` keeps its own size, and its row does not wrap: the label wraps beside
 * it instead. In a group, too, such a row stays a row across both columns (`flex`, which beats
 * the subgrid): a long label beside a switch must not widen the labels' column.
 */
export const fieldRow = [
  inlineFieldRow,
  "[--field-control:10rem]",
  "*:data-[slot=field-label]:min-w-0 *:data-[slot=field-label]:flex-auto",
  "@2xs/field-rows:*:data-[slot=field-label]:col-start-1",
  "@max-2xs/field-rows:*:data-[slot=field-label]:basis-full",
  "@2xs/field-rows:*:data-[slot=field-label]:wrap-anywhere @max-2xs/field-rows:*:data-[slot=field-label]:wrap-anywhere",
  "[&>:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]:w-(--field-control)",
  "[&>:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]:min-w-0",
  "[&>:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]:max-w-full",
  "@2xs/field-rows:[&>:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]:col-start-2",
  "@2xs/field-rows:[&>:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]:justify-self-end",
  "has-[>[data-slot=switch]]:flex-nowrap has-[>[data-slot=checkbox]]:flex-nowrap",
  "@2xs/field-rows:[[data-slot=field-row-group]>[data-slot=field]>&]:has-[>[data-slot=switch]]:flex",
  "@2xs/field-rows:[[data-slot=field-row-group]>[data-slot=field]>&]:has-[>[data-slot=checkbox]]:flex",
].join(" ");

/**
 * The group of the inline rows of one card (`FieldRowGroup`): one grid of two columns that all
 * its rows share, and the container (`field-rows`) whose width the rows go by.
 *
 * The labels' column is `minmax(min-content, max-content)` and the controls' column
 * `minmax(var(--field-control-min), 1fr)`. Grid sizing grows the labels' column to its widest
 * label on one line before the `fr` column gets any of the space, so as the card narrows the
 * controls' column narrows first, every control with it, down to `--field-control-min` (7.5rem);
 * only then do labels wrap, in their column. Help, errors and switch rows span both columns and
 * size neither. Below 18rem every row of the group puts its control under its label. Only the
 * fields it holds directly share the columns; a field deeper inside (in a `Fieldset`) keeps the
 * wrapping row of its own, and still stacks with the group below 18rem.
 *
 * Each `Field` in it is a subgrid of the two columns, so its row can be one too. The field and
 * the row keep the group's 16px between the columns: a subgrid with a gap of its own would set
 * its parts in from the columns' edges. A grid keeps an empty track's gap where a flex column
 * lets a closed error's negative margin cancel it, so the field's parts stand 6px apart by their
 * top margin instead, and its error, which brings its 6px inside its own growing box, by none.
 */
export const fieldRowGroup = [
  "@container/field-rows grid gap-x-4 gap-y-2 [--field-control-min:7.5rem]",
  "grid-cols-[minmax(min-content,max-content)_minmax(var(--field-control-min),1fr)]",
  "*:col-span-full",
  "[&>[data-slot=field]]:grid [&>[data-slot=field]]:grid-cols-subgrid",
  "[&>[data-slot=field]]:gap-x-4 [&>[data-slot=field]]:gap-y-0",
  "[&>[data-slot=field]>*]:col-span-full",
  "[&>[data-slot=field]>*+*:not([data-slot=field-error])]:mt-1.5",
  "[&>[data-slot=field]>[data-slot=field-error]]:mt-0",
].join(" ");
