"use client";

import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset";
import { createContext, use, useId, useLayoutEffect, useState } from "react";

import { OptionalMark, useOptionalNote } from "@/internal/optional-mark";
import { mergeClassName } from "@/lib/cn";

/**
 * Where an optional legend registers its hidden „Optional.“, so the fieldset lists it first in
 * its `aria-describedby`. `null` outside a `Fieldset` of ours.
 */
const OptionalNoteContext = createContext<((id: string | null) => void) | null>(null);

/**
 * One label over several controls: an address, a group of checkboxes, the options of a plan. For
 * a radio or checkbox group inside a `Field`, pass the group as `render`.
 */
export function Fieldset({
  className,
  "aria-describedby": describedBy,
  ...props
}: FieldsetPrimitive.Root.Props) {
  const [noteId, setNoteId] = useState<string | null>(null);
  const described = [noteId, describedBy].filter(Boolean).join(" ");
  return (
    <OptionalNoteContext value={setNoteId}>
      <FieldsetPrimitive.Root
        data-slot="fieldset"
        className={mergeClassName("flex min-w-0 flex-col gap-4", className)}
        aria-describedby={described === "" ? undefined : described}
        {...props}
      />
    </OptionalNoteContext>
  );
}

export type FieldsetLegendProps = FieldsetPrimitive.Legend.Props & {
  /**
   * The group may be left empty: a quiet „Optional“ stands beside the legend, and assistive
   * tech hears „Optional.“ before the group's description, as `FieldLabel optional` does for
   * one field.
   */
  optional?: boolean;
};

/** Names the group, in sentence case. It reads as the heading of the fields below it. */
export function FieldsetLegend({
  className,
  optional = false,
  children,
  ...props
}: FieldsetLegendProps) {
  return (
    <>
      <FieldsetPrimitive.Legend
        data-slot="fieldset-legend"
        className={mergeClassName(
          "text-base font-semibold text-fg data-disabled:text-on-disabled",
          className,
        )}
        {...props}
      >
        {optional ? <OptionalMark>{children}</OptionalMark> : children}
      </FieldsetPrimitive.Legend>
      {optional && <LegendNote />}
    </>
  );
}

/** The hidden „Optional.“ of an optional legend, beside it and not in it: not part of the name. */
function LegendNote() {
  const id = useId();
  const register = use(OptionalNoteContext);
  useLayoutEffect(() => {
    if (!register) return undefined;
    register(id);
    return () => register(null);
  }, [id, register]);
  return (
    <span id={id} data-slot="fieldset-optional-note" className="sr-only">
      {useOptionalNote()}
    </span>
  );
}
