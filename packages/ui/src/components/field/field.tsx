"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { type ComponentProps, useRef } from "react";

import { Icon } from "@/components/icon/icon";
import { FieldActionsContext, FieldDisabledContext } from "@/internal/field-context";
import { fieldRow, fieldRowGroup } from "@/internal/field-layout";
import { OptionalMark, OptionalNoteWords } from "@/internal/optional-mark";
import { cn, mergeClassName } from "@/lib/cn";

/**
 * Groups one control with its label, description and error, and wires them for assistive tech.
 * Validation, touched/dirty state and server errors come from Base UI's Field and Form.
 */
export function Field({ className, actionsRef, children, ...props }: FieldPrimitive.Root.Props) {
  const own = useRef<FieldPrimitive.Root.Actions | null>(null);
  const actions = actionsRef ?? own;
  return (
    <FieldPrimitive.Root
      data-slot="field"
      className={mergeClassName("flex flex-col gap-1.5", className)}
      actionsRef={actions}
      {...props}
    >
      {/* For a control that knows by itself when its text cannot be used: a date field. */}
      <FieldActionsContext value={actions}>
        <FieldDisabledContext value={props.disabled ?? false}>{children}</FieldDisabledContext>
      </FieldActionsContext>
    </FieldPrimitive.Root>
  );
}

export type FieldLabelProps = FieldPrimitive.Label.Props & {
  /**
   * The field may be left empty: a quiet „Optional“ stands beside the label, and assistive tech
   * hears „Optional.“ before the field's help instead (the mark is hidden from it, so the field
   * is named by its label alone). Mark the few optional fields of a form that is mostly
   * required, not every field of one that is mostly optional.
   */
  optional?: boolean;
};

/** Says what goes in, in sentence case. No colon, no asterisk. */
export function FieldLabel({ className, optional = false, children, ...props }: FieldLabelProps) {
  return (
    <>
      <FieldPrimitive.Label
        data-slot="field-label"
        className={mergeClassName(
          "text-control leading-5 font-medium text-fg data-disabled:text-on-disabled",
          className,
        )}
        {...props}
      >
        {optional ? <OptionalMark>{children}</OptionalMark> : children}
      </FieldPrimitive.Label>
      {optional && <OptionalNote />}
    </>
  );
}

/**
 * „Optional.“ as a description of the field nobody sees: Base UI lists it in the control's
 * `aria-describedby` before the visible help, which follows the label in the markup.
 */
function OptionalNote() {
  return (
    <FieldPrimitive.Description
      data-slot="field-optional-note"
      className="sr-only"
      // Phrasing content, as a label may stand where a block may not.
      render={<span />}
    >
      <OptionalNoteWords />
    </FieldPrimitive.Description>
  );
}

/**
 * A field's label and its control on one row, for a list of settings or the few choices of a
 * triage: the label at the start, the control at the end at 10rem, as `TextField` and
 * `SelectField` set theirs with `layout="inline"`. Help and error stay under the row, inside
 * the `Field`. A row on its own that is too narrow for the label on one line beside the control
 * puts the control under the label, at the start; the rows of a card go into a `FieldRowGroup`,
 * so they keep one alignment instead.
 *
 * Holds a `FieldLabel` and one control after it. Another width for the control is set on the
 * row (`[--field-control:14rem]`), as the row sizes whatever control it holds. A `Switch` or a
 * `Checkbox` stays at the end at its own size however long the label, which wraps beside it
 * instead.
 */
export function FieldRow({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="field-row" className={cn(fieldRow, className)} {...props} />;
}

/**
 * The rows of one card of settings, kept to one alignment: every label in one column at the
 * start, every control at the end of the other. As the card narrows, the controls narrow
 * together before any label wraps; where the rows are narrower than 18rem (a card of about
 * 20rem) every row puts its control under its label, so one row never stacks while the next
 * does not. A row with a `Switch` or a `Checkbox` stays a row, its label wrapping beside it.
 *
 * Put each `Field` in it directly, one row each: a `Field` with a `FieldRow`, or a `TextField`
 * or `SelectField` with `layout="inline"`, with help and error under its row as usual. Only those
 * share the columns: a field inside a `Fieldset` or another box in the group keeps a row of its
 * own (so place the group inside a form, not the form inside the group). The rows stand 8px
 * apart. The narrowest the controls get before labels wrap is `--field-control-min` (7.5rem),
 * set on the group (`[--field-control-min:9rem]`) for values that need more. A label word too
 * long for its column breaks inside the word, at a soft hyphen (`\u00AD`) where the copy has one.
 *
 * The group goes by its own width and lends none to the box around it, so it belongs in a box
 * with a width of its own, such as a card's content. In one that takes the width of what it
 * holds (a popover), give the group a width, or its rows get only what the rest leaves them.
 */
export function FieldRowGroup({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="field-row-group" className={cn(fieldRowGroup, className)} {...props} />;
}

/** One line of help that stays visible. Why we ask, or what format is expected. */
export function FieldDescription({ className, ...props }: FieldPrimitive.Description.Props) {
  return (
    <FieldPrimitive.Description
      data-slot="field-description"
      className={mergeClassName("text-sm text-fg-muted", className)}
      {...props}
    />
  );
}

/**
 * The error, shown when the field is invalid. A status never relies on colour: it carries an icon
 * and words that start with what to do ("Bitte geben Sie …").
 *
 * It opens by growing (`settle`), so what stands below is pushed down instead of jumping. The
 * negative margin cancels the field's gap while it is closed; the gap lives inside it instead.
 */
export function FieldError({ className, ...props }: FieldPrimitive.Error.Props) {
  return (
    <FieldPrimitive.Error
      data-slot="field-error"
      className={mergeClassName(
        [
          "-mt-1.5 grid grid-rows-[1fr] text-sm font-semibold text-danger",
          "transition-[grid-template-rows,opacity] spring-settle",
          "data-starting-style:grid-rows-[0fr] data-starting-style:opacity-0",
          "data-ending-style:grid-rows-[0fr] data-ending-style:opacity-0 data-ending-style:spring-leave",
        ],
        className,
      )}
      // Base UI supplies the validation message as `children` when the caller passes none.
      render={({ children, ...rest }) => (
        <div {...rest}>
          {/* The gap is padding inside the clipped row, so a closed line takes no room at all and
              its mount and unmount move nothing below it. */}
          <div className="min-h-0 overflow-hidden">
            <div className="flex items-start gap-1.5 pt-1.5">
              <Icon icon={AlertCircleIcon} size={14} className="mt-[0.2rem]" />
              <span>{children}</span>
            </div>
          </div>
        </div>
      )}
      {...props}
    />
  );
}
