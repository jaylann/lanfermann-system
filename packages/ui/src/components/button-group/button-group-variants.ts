import { cva, type VariantProps } from "class-variance-authority";

/**
 * The fitting of a `ButtonGroup`: the face, the edge and the shadow that all its keys share. Under
 * the pointer the whole fitting lifts; a press moves only the key that was pressed (see
 * `buttonGroupKeyVariants`), so the fitting itself stays where it is. Server-safe, like
 * `buttonVariants`.
 *
 * `--key-hover` and `--key-pressed` are what a key lays over the face (button-group.css has the
 * seams and the corners).
 */
export const buttonGroupVariants = cva(
  [
    "relative inline-flex shrink-0 items-stretch font-medium",
    "transition-[box-shadow] spring-seat",
    "has-[[data-group-key]:hover]:depth-raised-hover has-[[data-group-key]:hover]:spring-snap",
    "data-[orientation=vertical]:flex-col",
    // One over the other, a key's 44px target reaches into the keys above and below it: on a
    // touch screen the targets lie under the faces (touch.css). Sideways they never reach.
    "touch-row",
    // A group that cannot be used is one flat part, like a disabled button.
    "data-disabled:bg-disabled data-disabled:depth-flat",
  ],
  {
    variants: {
      variant: {
        /** The neutral fitting. The default. */
        secondary:
          "bg-raised depth-raised text-fg [--key-hover:var(--lf-hover)] [--key-pressed:var(--lf-raised-pressed)]",
        /** The committed action with a second way beside it: the dark key, split. */
        primary:
          "bg-key depth-raised text-on-key depth-tone-key [--key-hover:color-mix(in_srgb,currentColor_9%,transparent)] [--key-pressed:var(--lf-key-pressed)]",
        /** The ask, split. Indigo, at most once per view. */
        ask: "bg-accent depth-raised text-on-accent depth-tone-accent [--key-hover:color-mix(in_srgb,currentColor_12%,transparent)] [--key-pressed:var(--lf-accent-pressed)]",
      },
      size: {
        sm: "rounded-sm text-sm",
        md: "rounded-md text-control",
        lg: "rounded-lg text-control",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export type ButtonGroupVariants = VariantProps<typeof buttonGroupVariants>;

/**
 * For a fitting with a field as one of its segments (`data-group-field`, a `DateRangeField`
 * with `steps`): the fitting wears that field's states. While the field's text has the focus,
 * the accent's edge and the field's halo stand around the whole fitting, following its corners;
 * text that cannot be read turns the edge to danger, and its halo is the danger's.
 *
 * They lie on a layer over the fitting (`::after`), not in the fitting's own shadow: the edge
 * and the halo ease in on `snap` as every field's do, whatever the fitting's lift under the
 * pointer is doing on `seat`, and nothing changes size. Forced colours drop the layer; the text
 * shows its own outline there.
 *
 * Justin's pick (2026-12-15, #303) over a key's ring around the fitting and a ring inside the
 * field, and over a ring that appears at once or on `settle`.
 */
export const buttonGroupFieldStates = [
  "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-field-blank after:content-['']",
  "after:transition-[box-shadow] after:spring-snap",
  "has-[[data-group-field]_[data-field-control]:focus]:after:shadow-field-focus",
  "has-[[data-group-field]_[data-field-control][data-invalid]]:after:shadow-field-invalid",
  "has-[[data-group-field]_[data-field-control][data-invalid]:focus]:after:shadow-field-invalid-focus",
].join(" ");

/**
 * A key that cannot be pressed: a flat patch in the fitting, its label still readable. Left out
 * while a key is loading, which is disabled too but keeps its colour.
 */
export const buttonGroupKeyDisabledLook =
  "data-disabled:bg-disabled data-disabled:text-on-disabled";

/**
 * One key of the fitting. It has no face of its own: the fitting's gloss shows through and a wash
 * marks the key under the pointer. A press moves only this key: it takes the pressed colour and
 * the inner shade and goes down to the press scale, while the fitting and the other keys stay
 * still. On a touch screen its target grows to 44px up and down, never sideways, so two keys
 * side by side never take each other's taps; one over the other, the targets lie under the
 * faces (the fitting is a `touch-row`).
 */
export const buttonGroupKeyVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap outline-offset-2 select-none",
    "transition-[background-color,box-shadow,scale] spring-seat hover:bg-(--key-hover) hover:spring-snap",
    "active:scale-(--motion-press-scale) active:bg-(--key-pressed) active:inset-shadow-pressed active:spring-snap",
    // The key that opened a popup stays marked while it is open.
    "data-popup-open:bg-(--key-hover)",
    // With the keyboard on it a key rounds all four corners, so its ring closes around that key.
    "focus-visible:z-2 focus-visible:rounded-[inherit] focus-visible:outline-2 focus-visible:outline-accent",
    "pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:h-(--touch-target-size,2.75rem) pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-['']",
    // The fitting is a `touch-row`: there the target lies under the faces, as a
    // `touch-target`'s does, so keys one over the other keep each its own press.
    "pointer-coarse:after:z-[var(--touch-target-z,auto)]",
    "data-disabled:pointer-events-none",
  ],
  {
    variants: {
      size: {
        sm: "h-(--control-sm) gap-1.5 px-(--control-pad-sm)",
        md: "h-(--control-md) gap-2 px-(--control-pad-md)",
        lg: "h-(--control-lg) gap-2 px-(--control-pad-lg)",
      },
      /** A square key that holds one icon. */
      iconOnly: { true: "px-0", false: "" },
    },
    compoundVariants: [
      { iconOnly: true, size: "sm", class: "w-(--control-sm)" },
      { iconOnly: true, size: "md", class: "w-(--control-md)" },
      { iconOnly: true, size: "lg", class: "w-(--control-lg)" },
    ],
    defaultVariants: { size: "md", iconOnly: false },
  },
);
