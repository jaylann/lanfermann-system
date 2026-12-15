"use client";

import type { ReactNode } from "react";

import { Field, FieldDescription, FieldLabel } from "@/components/field/field";
import { Input, type InputProps } from "@/components/input/input";
import { drawn } from "@/internal/drawn";
import { FieldErrorLine } from "@/internal/field-error-line";
import {
  type FieldLayout,
  inlineFieldControl,
  inlineFieldLabel,
  inlineFieldRow,
} from "@/internal/field-layout";
import { cn } from "@/lib/cn";

export type TextFieldProps = {
  /** The key the text is submitted under, and the one a `Form`'s `errors` are matched by. */
  name: string;
  /** What goes in, as a noun in sentence case: „Name des Projekts“. No colon, no asterisk. */
  label: ReactNode;
  /** The line under the field that stays: what goes in, or what follows from it. */
  description?: ReactNode;
  /** The text when the form opens: what is stored, or nothing. */
  defaultValue?: string;
  /** The text, when the form holds it; give `onValueChange` with it. */
  value?: string;
  /** Told the text with every key, for a form whose other fields follow it. */
  onValueChange?: InputProps["onValueChange"];
  /** An example in italics („z. B. Website Bäckerei Kornprobst“), never the label. */
  placeholder?: string;
  /**
   * Whether the form refuses to be sent while the field is blank. The input is natively
   * `required`, so any form refuses it empty; the kit's `Form` also refuses spaces alone.
   */
  required?: boolean;
  /**
   * What a required field left blank is told on submit, as what to do: „Bitte geben Sie einen
   * Namen ein.“ Without it (or empty) the browser's own sentence shows, in the browser's
   * language. Text, not markup: for spaces alone it becomes the field's validation message.
   * Shown in the kit's `Form`; a plain `<form>` refuses an empty field in the browser's bubble.
   */
  requiredMessage?: string;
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
  /**
   * What kind of text it is. `email` and `url` are checked by the browser on submit, and a phone
   * offers its keyboard for them; the default is plain text.
   */
  type?: "text" | "email" | "url" | "tel";
  /**
   * The keyboard a phone offers, without a check: `url` for a domain („kornprobst.de“), which
   * `type="url"` would refuse for want of its `https://`.
   */
  inputMode?: InputProps["inputMode"];
  /**
   * What the browser may fill in from what it knows of the reader (`email`, `organization`).
   * Off by default: a form of the app asks for its own things, not for the reader's address.
   */
  autoComplete?: InputProps["autoComplete"];
  /** The most characters the field takes; the browser stops typing there. */
  maxLength?: number;
  /** False for what is no prose (a domain, a key, a slug), so it is not marked as misspelt. */
  spellCheck?: boolean;
  disabled?: boolean;
  /** The input's size. */
  size?: InputProps["size"];
  /**
   * `stacked` (the default): the label above, the input as wide as the field. `inline`: label
   * and input on one row, the input at the end at a width of its own, as `SelectField`'s inline
   * rows; help and error stay under the row. Where the row is too narrow for both, the input
   * goes under the label. The rows of one card go into a `FieldRowGroup`, which lines up their
   * controls and puts them under their labels all at once.
   */
  layout?: FieldLayout;
  /**
   * On the control (here the input), in either layout: its width in an inline row (10rem
   * unless given: `w-56`, or narrower, `w-24`), or a narrower one under a stacked label (`w-40`
   * for a postcode). `SelectField` takes the same prop for its trigger, so a list of settings
   * sizes both alike.
   */
  controlClassName?: string;
  /** On the field: its width in the form. Stacked, the input fills it. */
  className?: string;
};

/** Whether a field's value counts as not filled in: nothing, or only spaces and line breaks. */
export function isBlank(value: unknown): boolean {
  return typeof value !== "string" || value.trim() === "";
}

/**
 * The browser's own sentence for a required field left empty, in the browser's language: what a
 * field without `requiredMessage` says when only spaces were typed, which the browser's own check
 * lets through. Empty where the browser has none, and then the spaces pass as they would anyway.
 */
function browserRequiredSentence(): string {
  const probe = document.createElement("input");
  probe.required = true;
  return probe.validationMessage;
}

/**
 * One line of text as a field of a form: the label above, the input as wide as the field, one
 * line of help and the error under it, the way `SelectField` sets a choice. Use it for what a
 * form asks to be typed in one line (a name, a domain, a slug) and needs no more than this
 * field's props; for an input with something beside it (a unit, a button, a symbol), a field
 * that checks its text in a way of its own, or a `Textarea`, compose `Field` and its parts.
 *
 * The text is submitted under `name`, the label and the help are announced with the input, and
 * what the server rejects arrives through the `Form`'s `errors` and shows in the error line.
 * `required` is the input's own, so any form refuses an empty field. In the kit's `Form` it also
 * refuses spaces alone and says so in that line, in `requiredMessage`'s words or the browser's;
 * a plain `<form>` (a server action without the kit's `Form`) has only the browser's check,
 * which says it in its own bubble and lets spaces through. The browser fills in nothing unless
 * `autoComplete` says what.
 *
 * A client part, since the check of `required` is a function the `Field` runs; a server page
 * still places it with plain data, as `SelectField`. `onValueChange` needs a client form.
 */
export function TextField({
  name,
  label,
  description,
  defaultValue,
  value,
  onValueChange,
  placeholder,
  required = false,
  requiredMessage,
  error,
  optional,
  type,
  inputMode,
  autoComplete = "off",
  maxLength,
  spellCheck,
  disabled,
  size,
  layout = "stacked",
  controlClassName,
  className,
}: TextFieldProps) {
  const inline = layout === "inline";
  // An empty message is none: the browser's sentence shows instead of an empty line.
  const message = requiredMessage ? requiredMessage : undefined;
  const labelAndInput = (
    <>
      <FieldLabel
        optional={optional && !required}
        className={inline ? inlineFieldLabel : undefined}
      >
        {label}
      </FieldLabel>
      <Input
        type={type}
        defaultValue={defaultValue}
        value={value}
        onValueChange={onValueChange}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete={autoComplete}
        maxLength={maxLength}
        spellCheck={spellCheck}
        required={required}
        size={size}
        className={cn(inline && inlineFieldControl, controlClassName)}
      />
    </>
  );
  return (
    <Field
      name={name}
      disabled={disabled}
      invalid={drawn(error) || undefined}
      className={className}
      // Only spaces reach this: an empty field is the browser's own `valueMissing`, which Base UI
      // answers before it asks `validate`.
      validate={
        required
          ? (text) => (isBlank(text) ? (message ?? browserRequiredSentence()) : null)
          : undefined
      }
    >
      {inline ? (
        <div data-slot="text-field-row" className={inlineFieldRow}>
          {labelAndInput}
        </div>
      ) : (
        labelAndInput
      )}
      {description !== undefined && description !== null && (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldErrorLine requiredMessage={message} error={error} />
    </Field>
  );
}
