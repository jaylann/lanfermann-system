"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { type ReactNode, useContext, useState } from "react";

import { Icon } from "@/components/icon/icon";
import { drawn } from "@/internal/drawn";
import { FieldWordsContext, FormMessagesContext } from "@/internal/field-context";
import { mergeClassName } from "@/lib/cn";

export type FieldErrorProps = FieldPrimitive.Error.Props & {
  /**
   * What a required field left empty is told on submit, as what to do: „Bitte geben Sie an,
   * wie viele Tage.“ Without it (or empty) the browser's own sentence shows, in the browser's language.
   */
  requiredMessage?: ReactNode;
  /**
   * What a field is told whose value lies outside its `min` and `max`, as what it takes: „Bitte
   * geben Sie 1 bis 90 Tage ein.“ For a number, a date, a range of dates or a time. Without it
   * (or empty) the field names its limits itself, in the language of the `LocaleProvider`.
   */
  outOfRangeMessage?: ReactNode;
};

/**
 * The one error line of a field: `FieldError`, and the line inside the fields of a form that are
 * one part (`SelectField`, `TextField`), which also take the caller's `error`. It says, in this
 * order, `error`, what the field says for its own state (`requiredMessage`,
 * `outOfRangeMessage`, a control's own words) and what Base UI knows (a `Form`'s error, `validate`, the browser's
 * sentence). It is one line with changing words and never two beside each other, since a matched
 * and an unmatched line would both answer.
 *
 * The control keeps its native constraints, so a plain `<form>` refuses the field too, in the
 * browser's own bubble; inside the kit's `Form` (which does not let the browser check) the line
 * says it.
 *
 * With `error`, the field shows that message whatever its own state, for a caller that checks
 * the value itself and holds no kit `Form`.
 */
export function FieldErrorLine({
  requiredMessage,
  outOfRangeMessage,
  error,
  ...props
}: FieldErrorProps & {
  /** The caller's own message: while it draws anything (`drawn`), the line says it. */
  error?: ReactNode;
}) {
  const field = useContext(FieldWordsContext);
  const arriving = useContext(FormMessagesContext)?.arriving;
  const arrived = field?.name === undefined ? undefined : arriving?.[field.name];
  return (
    <FieldPrimitive.Validity>
      {({ validity }) => {
        const outOfRange = validity.rangeUnderflow || validity.rangeOverflow;
        // The control's words are general. What `validate` answered knows more, so it stays.
        const words = validity.customError ? undefined : field?.words;
        const own = validity.valueMissing
          ? requiredMessage
          : (outOfRange || field?.words?.outside) && drawn(outOfRangeMessage)
            ? outOfRangeMessage
            : outOfRange
              ? words?.range
              : validity.stepMismatch
                ? words?.step
                : undefined;
        return (
          <Line
            error={drawn(error) ? error : arrived}
            own={own}
            ownInvalid={validity.valid === false}
            {...props}
          />
        );
      }}
    </FieldPrimitive.Validity>
  );
}

/**
 * Base UI animates a line only when its `match` turns it on or off while mounted: a line mounted
 * already open never runs its `data-starting-style`. So a message from outside (`error`) toggles
 * `match` on this one line instead of mounting a line of its own.
 *
 * Cleared, the line closes over Base UI's last message, which is the browser's sentence or
 * nothing when it was not Base UI that had spoken. So the words given here are held as the text
 * while the line closes. Once the field is invalid by itself (`ownInvalid`: its own validity, or
 * a `Form`'s error), its own message replaces them.
 */
function Line({
  error,
  own,
  ownInvalid,
  className,
  ...props
}: FieldPrimitive.Error.Props & { error: ReactNode; own: ReactNode; ownInvalid: boolean }) {
  const shown = drawn(error);
  const [held, setHeld] = useState<ReactNode>(undefined);
  const words = shown ? error : ownInvalid ? own : held;
  // Stored during render (React's pattern for information from earlier renders): the line must
  // close over these words in the very commit that clears them.
  if (words !== held) setHeld(words);
  return (
    <FieldPrimitive.Error
      data-slot="field-error"
      match={shown || undefined}
      className={mergeClassName(
        [
          "-mt-1.5 grid grid-rows-[1fr] text-sm font-semibold text-danger",
          "transition-[grid-template-rows,opacity] spring-settle",
          "data-starting-style:grid-rows-[0fr] data-starting-style:opacity-0",
          "data-ending-style:grid-rows-[0fr] data-ending-style:opacity-0 data-ending-style:spring-leave",
        ],
        className,
      )}
      // Base UI supplies the validation message as `children` when none are given.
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
      // No `children` key at all for Base UI's own message: an explicit `undefined` would
      // replace it.
      {...(drawn(words) ? { children: words } : {})}
      {...props}
    />
  );
}
