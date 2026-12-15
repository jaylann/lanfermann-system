"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import { type ReactNode, useState } from "react";

import { FieldError } from "@/components/field/field";
import { drawn } from "@/internal/drawn";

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
 * the value itself and holds no kit `Form` (a form inside another's form, a pane). The message
 * stands in the general line, which stays mounted: set, it grows in as every error does; cleared,
 * it closes as it came, over the same words, unless the field has a message of its own to show.
 */
export function FieldErrorLine({
  requiredMessage,
  error,
}: {
  requiredMessage?: ReactNode;
  /** The caller's own message: while it draws anything (`drawn`), it is the only line. */
  error?: ReactNode;
}) {
  const required = drawn(requiredMessage) && !drawn(error);
  return (
    <>
      {required ? (
        <FieldError key="value-missing" match="valueMissing">
          {requiredMessage}
        </FieldError>
      ) : null}
      <FieldPrimitive.Validity>
        {(state) =>
          required && state.validity.valueMissing ? null : (
            <GeneralLine key="general" error={error} ownInvalid={state.validity.valid === false} />
          )
        }
      </FieldPrimitive.Validity>
    </>
  );
}

/**
 * The field's general line, which says the caller's `error` while it is set (`match`, so Base
 * UI shows it whatever the field's validity) and the field's own message otherwise.
 *
 * Base UI animates a line only when its `match` turns it on or off while mounted: a line mounted
 * already open never runs its `data-starting-style`. So the caller's message toggles `match` on
 * this one line instead of mounting a line of its own.
 *
 * Cleared, the line closes over Base UI's last message of its own, which is empty when only the
 * caller had spoken. So the caller's words are held and given as the text while the line closes;
 * once the field is invalid by itself (`ownInvalid`: its own validity, or a `Form`'s error), the
 * line says the field's message and the held words are dropped.
 */
function GeneralLine({ error, ownInvalid }: { error: ReactNode; ownInvalid: boolean }) {
  const shown = drawn(error);
  const [held, setHeld] = useState<ReactNode>(undefined);
  const words = shown ? error : ownInvalid ? undefined : held;
  // Stored during render (React's pattern for information from earlier renders): the line must
  // close over these words in the very commit that clears them.
  if (words !== held) setHeld(words);
  // No `children` key at all for the field's own message: an explicit `undefined` would replace
  // the message Base UI supplies.
  const text = drawn(words) ? { children: words } : {};
  return <FieldError match={shown || undefined} {...text} />;
}
