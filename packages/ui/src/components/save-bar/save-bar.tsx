"use client";

import { cva } from "class-variance-authority";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
} from "react";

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
   * with a hairline above it, on the card's surface, the way a pane ends; to run it to the edges,
   * give it the padding of the box it stands in as a negative margin (`-mx-6 px-6` in a
   * `CardContent`).
   */
  variant?: "dock" | "band";
  /**
   * What the dock is cut from, as an `ActionBar`'s `ground`. `ink` (the default): a dark sheet,
   * the way an `ActionBar` and a toast speak. `paper`: a light one, for a form on a dark part of
   * a light page, where the dark sheet would not stand apart. In dark mode both are a sheet of
   * the page. Not read by the band, which is the card's own foot.
   */
  ground?: "ink" | "paper";
};

const saveBarVariants = cva(
  // `dock-motion`: it comes and goes as the `ActionBar` does, rising and fading in, fading out.
  "pointer-events-auto dock-motion flex flex-wrap items-center gap-x-3 gap-y-2 text-control text-fg",
  {
    variants: {
      variant: {
        // 12px above the foot (and above the home indicator, where the foot is the window's),
        // and room above it for the top of its shadow while its place clips.
        dock: "mt-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] rounded-xl bg-raised depth-dock py-1.5 pr-1.5 pl-3.5",
        band: "border-t border-hairline bg-surface pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
      },
    },
    defaultVariants: { variant: "dock" },
  },
);

/** The fields a form may hand the focus to when the bar leaves and nothing else can take it. */
const FIELDS = [
  'input:not([type="hidden"])',
  "textarea",
  "select",
  '[contenteditable="true"]',
  ...["switch", "checkbox", "radio", "combobox", "slider"].map((role) => `[role="${role}"]`),
].join(", ");

/**
 * The first field of the form the bar saves that can take the focus: of the form around it, or
 * of the one named by `form`.
 */
function firstField(bar: HTMLElement, formId: string | undefined): HTMLElement | null {
  const named = formId ? document.getElementById(formId) : null;
  const form = named instanceof HTMLFormElement ? named : bar.closest("form");
  if (!form) return null;
  for (const field of form.querySelectorAll<HTMLElement>(FIELDS)) {
    if (bar.contains(field) || field.tabIndex < 0 || field.matches(":disabled")) continue;
    if (field.checkVisibility()) return field;
  }
  return null;
}

/** Whether the place's row is on its way open or shut. */
function rowsMoving(place: HTMLElement): boolean {
  return place
    .getAnimations()
    .some(
      (animation) =>
        animation instanceof CSSTransition &&
        animation.transitionProperty === "grid-template-rows" &&
        animation.playState !== "finished",
    );
}

/**
 * The bar at the foot of a form or a pane while what is typed differs from what is stored:
 * „Ungespeicherte Änderungen“, Discard and Save. By default it floats on Ink, as an `ActionBar`
 * and a toast speak: the system speaking about the form (`ground="paper"` for the light sheet,
 * `variant="band"` for a flat strip across the foot). It stays in reach while the form scrolls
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
 * politely. When it leaves while the focus is on one of its keys, the focus goes back to what
 * had it before it came into the bar, or else to the first field of the form, not to the page.
 * Word the message as a state („Ungespeicherte Änderungen“) and Save as what it saves when the
 * pane holds more than one thing („Regel speichern“).
 *
 * Hidden it takes no room of its own, but a gap of the box around it (a `Form`'s 16px) stays.
 * In a box that fades at its edges (a `StickyDetailPane`) the foot does not fade while it shows.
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
  ground = "ink",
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

  const place = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  // Where the keyboard was before it came into the bar: the bar is gone once the form is saved
  // or put back, and the focus would otherwise fall to the page.
  const cameFrom = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const own = bar.current;
    if (dirty || !own) return;
    // Right after the bar turned inert the browser has not moved the focus yet.
    if (!own.contains(document.activeElement)) return;
    const back = cameFrom.current?.isConnected ? cameFrom.current : firstField(own, form);
    back?.focus();
  }, [dirty, form]);

  // The place clips while it is shut (`data-shut`) and while its row moves (`data-moving`); at
  // rest open it clips nothing, so the dock's shadow is whole. Leaving, it starts to clip only
  // when its row starts to fold, after the fade's head start. Written on the element, not
  // rendered: where a transition stands is not a state of the bar.
  useLayoutEffect(() => {
    const box = place.current;
    if (!box) return;
    const moving = rowsMoving(box);
    if (dirty) {
      delete box.dataset.shut;
      // Opening: the row moves from this frame on.
      if (moving) box.dataset.moving = "";
    } else if (!moving) {
      // Shut without a move: hidden from the first render.
      delete box.dataset.moving;
      box.dataset.shut = "";
    }
  }, [dirty]);
  useEffect(() => {
    const box = place.current;
    if (!box) return;
    const ours = (event: TransitionEvent) =>
      event.target === box && event.propertyName === "grid-template-rows";
    const started = (event: TransitionEvent) => {
      if (ours(event)) box.dataset.moving = "";
    };
    const arrived = (event: TransitionEvent) => {
      // A change of mind cancels the move under way; the one to the new goal already runs.
      if (!ours(event) || rowsMoving(box)) return;
      delete box.dataset.moving;
      if (box.dataset.open === undefined) box.dataset.shut = "";
    };
    box.addEventListener("transitionstart", started);
    box.addEventListener("transitionend", arrived);
    box.addEventListener("transitioncancel", arrived);
    return () => {
      box.removeEventListener("transitionstart", started);
      box.removeEventListener("transitionend", arrived);
      box.removeEventListener("transitioncancel", arrived);
    };
  }, []);

  return (
    <div
      ref={place}
      data-slot="save-bar-place"
      data-open={dirty ? "" : undefined}
      className={cn(
        // Stuck to the foot of the box that scrolls; only the bar takes the pointer, so what is
        // scrolled under the room around a dock stays in reach.
        "pointer-events-none sticky bottom-0 z-10 grid data-moving:overflow-y-clip data-shut:overflow-y-clip",
        // Shut, its one row is nothing. It opens as the bar rises; leaving, it folds once the bar
        // has faded (`leave`), so what stands below glides up instead of jumping. Under reduced
        // motion it opens and folds at once, but still after the fade.
        "grid-rows-[0fr] transition-[grid-template-rows] delay-[120ms] spring-settle motion-reduce:duration-0",
        "data-open:grid-rows-[1fr] data-open:delay-0",
      )}
    >
      {/* What assistive tech hears when the bar appears. Outside the bar, which is inert while
          hidden: a live region has to be there before what it announces. The description is a
          span of its own, so it is read after a pause. */}
      <p role="status" data-slot="save-bar-status" className="sr-only">
        {dirty ? (
          <>
            <span>{said}</span>
            {description ? <span> {description}</span> : null}
          </>
        ) : null}
      </p>
      {/* The row's one item, bare: a padding, border or margin here would be a height the row
          cannot fold below. Its foot stands at the row's foot, so while the place opens the bar
          is shown from its foot up. */}
      <div data-slot="save-bar-frame" className="min-h-0 self-end">
        <div
          ref={mergeRefs(bar, ref)}
          data-slot="save-bar"
          data-variant={variant}
          // The dock speaks on its own ground, as an `ActionBar` does; the band is the card's.
          data-theme={variant === "dock" ? ground : undefined}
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
          {/* Heard through the status above and as the name of the bar. As tall as the keys, so
              where the keys wrap under it the words keep the same room above them. */}
          <div
            data-slot="save-bar-text"
            aria-hidden
            className="mr-auto flex min-h-(--control-sm) min-w-0 flex-col justify-center"
          >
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
              onClick={(event) => {
                // Hidden, it is still the form's default key, and Enter in a field of a form
                // that has not changed would submit it. Not `disabled`: that would change its
                // colour while it fades out.
                if (!dirty) {
                  event.preventDefault();
                  return;
                }
                onSave?.();
              }}
            >
              {saveLabel ?? messages.saveBar.save}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
