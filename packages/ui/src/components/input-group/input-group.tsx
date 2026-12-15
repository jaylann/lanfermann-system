"use client";

import { type ComponentProps, useContext } from "react";

import { Button, type ButtonProps } from "@/components/button/button";
import { ButtonGroupContext, useButtonGroup } from "@/components/button-group/button-group-context";
import {
  fieldShell,
  fieldShellJoined,
  fieldShellSize,
  type FieldSize,
  focusFieldControl,
} from "@/internal/field";
import {
  FieldDisabledContext,
  FieldJoinContext,
  FieldShellContext,
} from "@/internal/field-context";
import { cn, mergeClassName } from "@/lib/cn";

export type InputGroupProps = ComponentProps<"div"> & {
  /** The size of the whole field; the `Input` inside follows it. */
  size?: FieldSize;
};

/**
 * A field with something standing beside the text: an icon in front of a search, a unit behind an
 * amount, a button that reveals a password. The group wears the field (edge, halo, invalid and
 * disabled look) and the `Input` inside it goes bare, so the two read as one socket.
 *
 * Put an `InputGroupAddon` or an `InputGroupButton` before or after the `Input`; their place in
 * the markup is their place in the field. Label the `Input` as usual, with a `FieldLabel` or an
 * `aria-label`: an adornment is not a label. If a unit matters for understanding the value, say
 * it in the label too ("Betrag in Euro").
 *
 * The field stays a field inside a `ButtonGroup`. Joined between two of its keys (a
 * `DateRangeField` with `steps`, which says so through `FieldJoinContext`), it is a segment of
 * the fitting: it gives up its socket for the fitting's raised face, a seam divides it from the
 * keys as it divides two keys, and the fitting wears its focus and its invalid edge around all
 * three (`buttonGroupFieldStates`). Its own buttons remain quiet keys of the field and never
 * become keys of the group's fitting, which would lift the fitting under the pointer and press
 * in with the inner shade; a disabled group disables the field's own keys that ask
 * (`FieldDisabledContext`). A field that only opens a list is not a `Button` laid over the
 * whole group either: a key's press shrinks it inside the edge, which reads as pressed. That is
 * a `Select`, or a `DateRangeField` with `calendar={false}`.
 */
export function InputGroup({
  className,
  size = "md",
  onMouseDown,
  children,
  ...props
}: InputGroupProps) {
  const group = useButtonGroup();
  const joined = useContext(FieldJoinContext);
  const fieldDisabled = useContext(FieldDisabledContext);
  return (
    <FieldShellContext value={true}>
      <div
        data-slot="input-group"
        data-size={size}
        data-group-field={joined ? "" : undefined}
        className={cn(
          joined ? fieldShellJoined : fieldShell,
          fieldShellSize[size],
          // Between keys: square, in the field's own weight rather than the fitting's, taking
          // the room the keys leave.
          joined && "min-w-0 flex-1 rounded-none font-normal",
          className,
        )}
        // The whole field is the target, as on a plain input: a press on an icon, a unit or the
        // padding lands in the input.
        onMouseDown={(event) => {
          onMouseDown?.(event);
          if (!event.defaultPrevented) focusFieldControl(event);
        }}
        {...props}
      >
        {/* A field's keys belong to the field, not to a ButtonGroup it stands in. */}
        <ButtonGroupContext value={undefined}>
          <FieldJoinContext value={false}>
            <FieldDisabledContext value={fieldDisabled || Boolean(group?.disabled)}>
              {children}
            </FieldDisabledContext>
          </FieldJoinContext>
        </ButtonGroupContext>
      </div>
    </FieldShellContext>
  );
}

/**
 * Something to read beside the value: an `Icon`, or a short text such as a unit ("€", "Std.") or
 * a fixed prefix ("https://"). Muted, so the typed value stays the loudest thing in the field.
 * It keeps 8px to the value, which reads as a space; a prefix that runs on into the value closes
 * that with `className="-mr-1.5"`.
 */
export function InputGroupAddon({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="input-group-addon"
      className={cn(
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap text-fg-muted select-none first:pl-(--field-pad) last:pr-(--field-pad)",
        "group-has-[[data-field-control][data-disabled]]/field:text-on-disabled",
        className,
      )}
      {...props}
    />
  );
}

export type InputGroupButtonProps = Omit<
  Extract<ButtonProps, { iconOnly: true }>,
  "iconOnly" | "variant" | "size"
>;

/**
 * A quiet icon button inside the field: reveal a password, clear the text, open a picker. It sits
 * 3px inside the edge and takes the concentric corner (the field's radius minus that inset). It
 * has no visible label, so it needs an `aria-label`; a toggle also takes `aria-pressed`.
 *
 * Its inset at the field's edge counts the field's real parts only. As the trigger of a popup
 * (a date field's calendar key) it gets two hidden siblings while the popup is open, Base UI's
 * focus guards; were they counted, it would no longer be the last part, lose its inset and
 * move 3px as the popup opens (#303).
 */
export function InputGroupButton({ className, ...props }: InputGroupButtonProps) {
  return (
    <Button
      iconOnly
      variant="quiet"
      className={mergeClassName(
        [
          "size-[calc(var(--field-height)-6px)] rounded-[calc(var(--field-radius)-3px)] text-fg-muted hover:text-fg",
          "[&:nth-child(1_of_:not([data-base-ui-focus-guard]))]:ml-[3px] [&:nth-last-child(1_of_:not([data-base-ui-focus-guard]))]:mr-[3px]",
          // Inside the field there is no room for the usual 2px gap around the outline.
          "focus-visible:outline-offset-0",
        ],
        className,
      )}
      {...props}
      data-slot="input-group-button"
    />
  );
}
