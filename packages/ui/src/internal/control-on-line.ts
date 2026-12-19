/**
 * A small control (`--control-sm` high) that takes the room of one line of the text it stands
 * beside, standing out above and below it by the same amount, so its middle is the middle of the
 * line and the row is no taller than the text. `1lh` is read where this is set: put it on a box
 * in that text's size, not on the button. A `Banner`'s close key and a `LabeledPart`'s actions
 * stand this way; a variant of it (`@lg/banner:`) has to be written out, as Tailwind reads only
 * whole class names.
 */
export const controlOnLine = "-my-[calc((var(--control-sm)-1lh)/2)]";
