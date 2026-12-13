"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import type { ReactNode } from "react";

import { FieldError } from "@/components/field/field";

/**
 * The one error line of a field of a form that is one part (`SelectField`, `TextField`): what
 * the form put on the field, or what the field says for itself. With `requiredMessage`, a
 * required field left empty says that instead of the browser's own sentence, and only that: the
 * general line stays away while the value is missing, so two lines never show at once (a matched
 * and an unmatched `FieldError` beside each other would both answer).
 *
 * The control keeps its native `required`, so a plain `<form>` refuses an empty field too, in
 * the browser's own bubble; inside the kit's `Form` (which does not let the browser check) the
 * line says it. An empty `requiredMessage` counts as none.
 *
 * With `error`, the field shows that message whatever its own state, for a caller that checks
 * the value itself and holds no kit `Form` (a form inside another's form, a pane). The line
 * enters as every error does and leaves at once once `error` is gone.
 */
export function RequiredFieldError({
  requiredMessage,
  error,
}: {
  requiredMessage?: ReactNode;
  /** The caller's own message (`hasError`): while there is one, it is the only line. */
  error?: ReactNode;
}) {
  if (hasError(error)) return <FieldError match>{error}</FieldError>;
  if (requiredMessage === undefined || requiredMessage === null || requiredMessage === "") {
    return <FieldError />;
  }
  return (
    <>
      <FieldError match="valueMissing">{requiredMessage}</FieldError>
      <FieldPrimitive.Validity>
        {(state) => (state.validity.valueMissing ? null : <FieldError />)}
      </FieldPrimitive.Validity>
    </>
  );
}

/**
 * Whether a field was given a message of its own to show: not nothing, `false` or an empty
 * string. The field is then invalid (`Field invalid`) and its line says the message.
 */
export function hasError(error: ReactNode): boolean {
  return error !== undefined && error !== null && error !== false && error !== "";
}
