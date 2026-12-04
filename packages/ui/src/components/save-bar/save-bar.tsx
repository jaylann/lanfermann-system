"use client";

import { cva } from "class-variance-authority";
import { type ComponentProps, type ReactNode, useId, useLayoutEffect, useRef } from "react";

import { Button } from "@/components/button/button";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";
import { useLocale } from "@/locale/locale";

export type SaveBarProps = Omit<ComponentProps<"div">, "children"> & {
  /** The form differs from what is stored: the bar shows. */
  dirty: boolean;
  /**
   * Saving is under way: Save shows the spinner and keeps its width and the focus, and Discard
   * cannot be pressed until it is over.
   */
  pending?: boolean;
  /** Called by Discard. Put the form back to what is stored here. */
  onDiscard: () => void;
  /**
   * Called by Save. Without it Save is the submit key of the form around the bar (or of the one
   * named by `form`): the form's own submit runs, Enter in a field submits as well, and a Server
   * Action keeps its path.
   */
  onSave?: () => void;
  /** The `id` of the form Save submits, where the bar stands outside it. Not read with `onSave`. */
  form?: string;
  /** What the bar says: „Ungespeicherte Änderungen“. */
  message?: ReactNode;
  /**
   * A line under the message, for what saving does beyond saving: „Speichern beendet den
   * laufenden Vorfall.“ Most bars need none.
   */
  description?: ReactNode;
  /** The words of the save key: „Speichern“, or what it saves („Regel speichern“). */
  saveLabel?: ReactNode;
  /** The words of the discard key: „Verwerfen“. */
  discardLabel?: ReactNode;
  /**
   * How it is cut. `dock` (the default): the `ActionBar`'s cut, a key that floats (`depth-dock`),
   * 12px above the foot of the box and as wide as the form. `band`: a flat strip across the foot
   * with a hairline above it, on the card's surface, the way a pane ends; to run it to a card's
   * edges, give it the card's padding as a negative margin (`-mx-5 px-5`).
   */
  variant?: "dock" | "band";
};

const saveBarVariants = cva(
  // `action-bar-motion`: it comes and goes as the `ActionBar` does, rising and fading in, fading
  // out. `self-end` and `min-h-0`: while its place opens it is shown from its foot up.
  "pointer-events-auto action-bar-motion flex min-h-0 flex-wrap items-center gap-x-3 gap-y-2 self-end text-control text-fg",
  {
    variants: {
      variant: {
        // 12px above the foot, and room above it for the top of its shadow, which the place
        // would clip.
        dock: "my-3 rounded-xl bg-raised depth-dock py-1.5 pr-1.5 pl-3.5",
        band: "border-t border-hairline bg-surface py-3",
      },
    },
    defaultVariants: { variant: "dock" },
  },
);

/**
 * The bar at the foot of a form or a pane while what is typed differs from what is stored:
 * „Ungespeicherte Änderungen“, Discard and Save. It stays in reach while the form scrolls
 * (`sticky` at the foot of the box that scrolls) and is there only while `dirty`: it rises and
 * fades in with the first change and fades out once the form is saved or put back. Unseen it is
 * out of reach of the keyboard and of assistive tech, and takes no room.
 *
 * Put it last in the form, so Save submits it and Enter in a field does too; outside the form,
 * name it with `form`, or save from `onSave`. Keep `pending` true while saving: Save turns to a
 * spinner and Discard waits. Discard puts the form back at once, without asking: what is lost
 * is only what was typed since the last save.
 *
 * It does not take the focus when it appears, and assistive tech hears the message once,
 * politely. When it leaves while the focus is on one of its keys, the focus goes back to where
 * it came from (the field last changed), not to the page. Word the message as a state
 * („Ungespeicherte Änderungen“) and Save as what it saves when the pane holds more than one
 * thing („Regel speichern“).
 *
 * Hidden it takes no room of its own, but a gap of the box around it (a `Form`'s 16px) stays.
 * Not inside a `StickyDetailPane`'s scrolling box: its fade would fade the bar as well.
 */
export function SaveBar({
  dirty,
  pending = false,
  onDiscard,
  onSave,
  form,
  message,
  description,
  saveLabel,
  discardLabel,
  variant = "dock",
  className,
  ref,
  onFocus,
  ...props
}: SaveBarProps) {
  const { messages } = useLocale();
  const id = useId();
  const messageId = `${id}-message`;
  const descriptionId = `${id}-description`;
  const said = message ?? messages.saveBar.message;

  const bar = useRef<HTMLDivElement>(null);
  // Where the keyboard was before it came into the bar: the bar is gone once the form is saved
  // or put back, and the focus would otherwise fall to the page.
  const cameFrom = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (dirty) return;
    // Right after the bar turned inert the browser has not moved the focus yet.
    const stranded = bar.current?.contains(document.activeElement) ?? false;
    if (stranded && cameFrom.current?.isConnected) cameFrom.current.focus();
  }, [dirty]);

  return (
    <div
      data-slot="save-bar-place"
      data-open={dirty ? "" : undefined}
      className={cn(
        // Stuck to the foot of the box that scrolls; only the bar takes the pointer, so what is
        // scrolled under the room around a dock stays in reach.
        "pointer-events-none sticky bottom-0 z-10 grid overflow-y-clip",
        // Hidden, its one row is nothing. It opens as the bar rises; leaving, it folds once the
        // bar has faded (`leave`), so what stands below glides up instead of jumping.
        "grid-rows-[0fr] transition-[grid-template-rows] delay-[120ms] spring-settle motion-reduce:transition-none",
        "data-open:grid-rows-[1fr] data-open:delay-0",
      )}
    >
      {/* What assistive tech hears when the bar appears. Outside the bar, which is inert while
          hidden: a live region has to be there before what it announces. */}
      <p role="status" className="sr-only">
        {dirty ? (
          <>
            {said}
            {description ? <> {description}</> : null}
          </>
        ) : null}
      </p>
      <div
        ref={mergeRefs(bar, ref)}
        data-slot="save-bar"
        data-variant={variant}
        data-open={dirty ? "" : undefined}
        role="group"
        aria-labelledby={messageId}
        aria-describedby={description ? descriptionId : undefined}
        // Unseen, it is out of reach of the keyboard and of assistive tech as well.
        inert={!dirty}
        // The caller's own handler runs beside the bar's, never in its place.
        onFocus={(event) => {
          onFocus?.(event);
          const from = event.relatedTarget;
          if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
            cameFrom.current = from;
          }
        }}
        className={cn(saveBarVariants({ variant }), className)}
        {...props}
      >
        {/* Heard through the status above and as the name of the bar: read out only once. */}
        <div data-slot="save-bar-text" aria-hidden className="mr-auto flex min-w-0 flex-col">
          <span id={messageId} data-slot="save-bar-message" className="font-medium">
            {said}
          </span>
          {description ? (
            <span
              id={descriptionId}
              data-slot="save-bar-description"
              className="text-sm text-fg-muted"
            >
              {description}
            </span>
          ) : null}
        </div>
        <div data-slot="save-bar-actions" className="ml-auto flex shrink-0 items-center gap-1.5">
          <Button
            data-slot="save-bar-discard"
            variant="quiet"
            size="sm"
            // Refused while saving, but it keeps the focus if it has it.
            disabled={pending}
            focusableWhenDisabled
            onClick={() => onDiscard()}
          >
            {discardLabel ?? messages.saveBar.discard}
          </Button>
          <Button
            data-slot="save-bar-save"
            variant="primary"
            size="sm"
            loading={pending}
            type={onSave ? "button" : "submit"}
            form={onSave ? undefined : form}
            onClick={onSave && (() => onSave())}
          >
            {saveLabel ?? messages.saveBar.save}
          </Button>
        </div>
      </div>
    </div>
  );
}
