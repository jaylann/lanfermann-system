import type { ReactNode } from "react";

import { Field, FieldDescription, FieldLabel } from "@/components/field/field";
import {
  Select,
  SelectContent,
  type SelectOption,
  type SelectOptionGroup,
  type SelectProps,
  SelectTrigger,
  type SelectTriggerProps,
} from "@/components/select/select";
import { drawn } from "@/internal/drawn";
import { FieldErrorLine } from "@/internal/field-error-line";
import {
  type FieldLayout,
  inlineFieldControl,
  inlineFieldLabel,
  inlineFieldRow,
} from "@/internal/field-layout";
import { cn } from "@/lib/cn";
import { Localized } from "@/locale/localized";

/** What a `SelectField` can list: what `Select` takes as `items`, with text values. */
export type SelectFieldItems =
  | Readonly<Record<string, ReactNode>>
  | ReadonlyArray<SelectOption>
  | ReadonlyArray<SelectOptionGroup>;

export type SelectFieldProps = {
  /** The key the choice is submitted under, and the one a `Form`'s `errors` are matched by. */
  name: string;
  /** What is chosen, as a noun in sentence case: „Status“. No colon, no asterisk. */
  label: ReactNode;
  /** The line under the field that stays: what follows from the choice. */
  description?: ReactNode;
  /**
   * The options, in the order they are listed: a `{ value: label }` record, or `Select`'s
   * `{ value, label, icon?, mark?, detail?, disabled? }` objects, or groups of those (a group
   * whose label is left empty lists its options without one).
   */
  items: SelectFieldItems;
  /** The value chosen when the form opens: what is stored, or the usual choice. */
  defaultValue?: string | null;
  /** The chosen value, when the form holds it; give `onValueChange` with it. */
  value?: string | null;
  /** Told each new choice, for a form whose other fields follow it. */
  onValueChange?: SelectProps<string>["onValueChange"];
  /** Whether the form refuses to be sent while nothing is chosen. */
  required?: boolean;
  /**
   * What a required field left empty is told on submit, as what to do: „Bitte wählen Sie einen
   * Status.“ Without it the browser's own sentence shows, in the browser's language.
   */
  requiredMessage?: ReactNode;
  /**
   * A message the page holds for the field, shown in its error line while it is set, with the
   * field marked invalid: for a form that checks its values itself and has no kit `Form` (one
   * that stands inside another's form, a pane, a dialog). It replaces the field's own line
   * (`requiredMessage`, a `Form`'s `errors`) while set. Word it as what to do.
   */
  error?: ReactNode;
  /**
   * The field may be left empty: a quiet „Optional“ beside the label, and „Optional.“ for
   * assistive tech before the help (`FieldLabel optional`). A `required` field ignores it.
   */
  optional?: boolean;
  disabled?: boolean;
  /** Shown while nothing is chosen, in italics like any placeholder. */
  placeholder?: ReactNode;
  /** The trigger's size. */
  size?: SelectTriggerProps["size"];
  /** Whether the list is open when the field first shows. */
  defaultOpen?: boolean;
  /** Whether the page behind the open list is locked (the default), as `Select`'s `modal`. */
  modal?: boolean;
  /**
   * `stacked` (the default): the label above, the trigger as wide as the field. `inline`: the
   * label and the trigger on one row, the trigger at the end at a width of its own, for a list
   * of settings or the few choices of a triage; help and error stay under the row. Where the
   * row is too narrow for both (a phone, a long label), the trigger goes under the label. The
   * rows of one card go into a `FieldRowGroup`, which lines up their controls and puts them under
   * their labels all at once.
   */
  layout?: FieldLayout;
  /**
   * On the control (here the trigger), in either layout: its width in an inline row (10rem
   * unless given: `w-56`, or narrower, `w-24`), or a narrower one under a stacked label.
   * `TextField` takes the same prop for its input, so a list of settings sizes both alike.
   */
  controlClassName?: string;
  /** On the field: its width in the form. Stacked, the trigger fills it. */
  className?: string;
};

/**
 * One value out of a list, as a field of a form: the label above, the select as wide as the
 * field, one line of help and the error under it. The choice is submitted under `name`, the
 * label and the help are announced with the trigger, and a click on the label puts the focus
 * there. Use it wherever a form asks for one of a few known values (a state, a kind, a plan);
 * for a select that stands alone in a toolbar, compose `Select` yourself. A list of settings,
 * where each choice is a short row with its label at the start, takes `layout="inline"`.
 *
 * It has no hooks of its own, so a server page can place it: everything it takes is plain data
 * (leave `onValueChange` to a client form). What the server rejects arrives through the
 * `Form`'s `errors` under the same `name` and shows in the error line.
 */
export function SelectField({
  name,
  label,
  description,
  items,
  defaultValue,
  value,
  onValueChange,
  required,
  requiredMessage,
  error,
  optional,
  disabled,
  // A client leaf says it in the provider's language: this file stays server-safe.
  placeholder = <Localized ns="selectField" name="placeholder" />,
  size,
  defaultOpen,
  modal,
  layout = "stacked",
  controlClassName,
  className,
}: SelectFieldProps) {
  const inline = layout === "inline";
  const labelAndSelect = (
    <>
      {/* Not a native label: one would press the trigger with every click and pass it its
          hover. As a plain element a click puts the focus on the trigger and leaves it closed. */}
      <FieldLabel
        nativeLabel={false}
        render={<div />}
        // A required field is never marked optional, whatever the caller passed.
        optional={optional && !required}
        className={inline ? inlineFieldLabel : undefined}
      >
        {label}
      </FieldLabel>
      <Select
        items={items}
        defaultValue={defaultValue}
        value={value}
        onValueChange={onValueChange}
        required={required}
        defaultOpen={defaultOpen}
        modal={modal}
      >
        <SelectTrigger
          size={size}
          placeholder={placeholder}
          className={cn(inline ? inlineFieldControl : "w-full", controlClassName)}
        />
        {/* Lists `items` itself, on the client: this file stays free of hooks. */}
        <SelectContent />
      </Select>
    </>
  );
  return (
    // The name and `disabled` belong to the field: the select reads both from it, and so do the
    // label (its disabled look) and the form (its errors). `required` is the control's own.
    <Field
      name={name}
      disabled={disabled}
      invalid={drawn(error) || undefined}
      className={className}
    >
      {inline ? (
        <div data-slot="select-field-row" className={inlineFieldRow}>
          {labelAndSelect}
        </div>
      ) : (
        labelAndSelect
      )}
      {description !== undefined && description !== null && (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldErrorLine requiredMessage={requiredMessage} error={error} />
    </Field>
  );
}
