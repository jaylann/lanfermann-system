"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import type { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { Fragment, type ReactNode, useCallback, useContext, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { Field, FieldLabel } from "@/components/field/field";
import { Icon } from "@/components/icon/icon";
import { InputGroupButton } from "@/components/input-group/input-group";
import { PopoverClose, PopoverContent, PopoverTrigger } from "@/components/popover/popover";
import { TimeField, type TimeFieldProps } from "@/components/time-field/time-field";
import type { FieldSize } from "@/internal/field";
import { FieldDisabledContext } from "@/internal/field-context";
import { FieldErrorLine } from "@/internal/field-error-line";
import type { TypedInputProps } from "@/internal/typed-input";
import { useLocale } from "@/locale/locale";

/**
 * The button at the end of a date field that opens its calendar. A field that cannot be changed
 * (disabled, by itself or through its `Field`, or read-only) does not open one.
 */
export function PickerButton({
  size,
  disabled,
  label,
}: {
  size?: FieldSize;
  disabled?: boolean;
  /** Names the button for assistive tech. „Kalender öffnen“ unless given. */
  label?: string;
}) {
  const { messages } = useLocale();
  const off = useContext(FieldDisabledContext) || disabled;
  return (
    <PopoverTrigger
      render={
        <InputGroupButton aria-label={label ?? messages.picker.open} disabled={off}>
          <Icon icon={Calendar03Icon} size={size === "sm" ? 14 : 16} />
        </InputGroupButton>
      }
    />
  );
}

/**
 * How the sheet was opened, which decides where the focus goes: `press` (a press into the
 * field's text) leaves it in the text, to type on; `key` (ArrowDown in the text) and `button`
 * (the calendar button) put it on the chosen day.
 */
type Opening = "press" | "key" | "button";

type InputHandlers = Pick<TypedInputProps, "onPointerUp" | "onKeyDown" | "onBlur">;

export type PickerSheetState = {
  open: boolean;
  /** For the field's `Popover`. */
  onOpenChange: (open: boolean, details: PopoverPrimitive.Root.ChangeEventDetails) => void;
  /** Closes the sheet: a day or a preset was the whole answer. */
  close: () => void;
  /** For the `ref` of the whole field (its `InputGroup`), which the sheet hangs from. */
  setAnchor: (element: HTMLDivElement | null) => void;
  /** The text's own handlers, with the caller's (`own`) run after them. */
  inputHandlers: (own: InputHandlers) => Required<InputHandlers>;
  /** What `PickerSheet` takes. */
  anchor: HTMLDivElement | null;
  setSheet: (element: HTMLDivElement | null) => void;
  opening: Opening;
  /** Counts the openings: each one starts the sheet's content afresh. */
  round: number;
  /**
   * Where the focus goes once the sheet has gone, decided as it closes: back to what opened it
   * (the text, or the calendar button) when the focus was in the sheet, else nowhere.
   */
  back: HTMLElement | boolean;
};

/**
 * What the focus goes to in the sheet: the day the calendar's keys start from, else the month a
 * grid of months starts from, else, where the presets stand alone, the chosen one, or the first
 * that can be taken where none is chosen or the chosen one's own days are past the limits.
 */
const firstFocus = (sheet: HTMLElement | null) =>
  sheet?.querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]') ??
  sheet?.querySelector<HTMLElement>('[data-slot="calendar-month"][tabindex="0"]') ??
  sheet?.querySelector<HTMLElement>(
    '[data-slot="date-range-field-preset"][aria-pressed="true"]:enabled',
  ) ??
  sheet?.querySelector<HTMLElement>('[data-slot="date-range-field-preset"]:enabled') ??
  null;

const within = (node: EventTarget | null, part: HTMLElement | null) =>
  node instanceof Node && part?.contains(node) === true;

/**
 * Whether a date field's sheet is open, and how the field's text opens and closes it.
 *
 * - A press into the text opens it and leaves the focus there: the presets and the calendar
 *   are at hand, and typing goes on. ArrowDown in the text opens it (or, open, goes into it)
 *   with the focus on the chosen day, the habit of a combobox. The calendar button opens it
 *   with the focus on that day, as before.
 * - A press into the text while it is open, or the focus coming back to the text, does not
 *   close it. Tab, Enter (the text is read, as always), Escape and a press anywhere else do.
 *   Escape closes the sheet alone, not a dialog the field stands in: that is the next one's.
 *   Opened from the text, it gives the focus back to the text when it closes from inside.
 * - The calendar button, pressed while the sheet stands open over the text, goes into the
 *   calendar instead of closing it.
 * - A field that cannot be changed (disabled, by itself or through its `Field`, or read-only)
 *   never opens.
 *
 * The elements are held in state, not refs, since the field hands them on while it renders.
 */
export function usePickerSheet({
  disabled,
  readOnly,
}: {
  disabled?: boolean;
  readOnly?: boolean;
}): PickerSheetState {
  const off = useContext(FieldDisabledContext) || Boolean(disabled) || Boolean(readOnly);
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState<Opening>("button");
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);
  const [sheet, setSheet] = useState<HTMLDivElement | null>(null);
  const [input, setInput] = useState<HTMLInputElement | null>(null);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [round, setRound] = useState(0);
  const [back, setBack] = useState<HTMLElement | boolean>(false);

  const show = (way: Opening, from?: HTMLInputElement) => {
    if (from) setInput(from);
    setOpening(way);
    setRound((count) => count + 1);
    setOpen(true);
  };

  // Decided now, not when the sheet is gone after fading out: by then its focus may have fallen
  // to the page. (Base UI's own choice is made once per mount, and a sheet opened again while
  // it fades out would send the focus to whatever opened it the time before.)
  const shut = () => {
    const from = opening === "button" ? (trigger ?? true) : input;
    setBack(from !== null && within(document.activeElement, sheet) ? from : false);
    setOpen(false);
  };

  const onOpenChange: PickerSheetState["onOpenChange"] = (next, details) => {
    if (next) {
      if (off) return;
      if (details.trigger instanceof HTMLElement) setTrigger(details.trigger);
      show("button");
      return;
    }
    // A press into the field, or the focus coming back to its text, is not a press elsewhere.
    if (details.reason === "outside-press" || details.reason === "focus-out") {
      const { event } = details;
      const to = event instanceof globalThis.FocusEvent ? event.relatedTarget : event.target;
      if (within(to, anchor)) {
        details.cancel();
        return;
      }
    }
    if (details.reason === "trigger-press" && opening === "press") {
      details.cancel();
      if (details.trigger instanceof HTMLElement) setTrigger(details.trigger);
      setOpening("button");
      firstFocus(sheet)?.focus();
      return;
    }
    shut();
  };

  const inputHandlers = (own: InputHandlers): Required<InputHandlers> => ({
    onPointerUp: (event) => {
      // `pointerup`, not `pointerdown`: a finger that scrolls the page is cancelled before it.
      if (!off && !open && event.button === 0) show("press", event.currentTarget);
      own.onPointerUp?.(event);
    },
    onKeyDown: (event) => {
      const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
      if (event.key === "ArrowDown" && plain && !off) {
        event.preventDefault();
        if (open) {
          setInput(event.currentTarget);
          setOpening("key");
          firstFocus(sheet)?.focus();
        } else {
          show("key", event.currentTarget);
        }
      } else if (open && (event.key === "Tab" || event.key === "Enter")) {
        // Typing has ended: the text is read (`TypedInput`) and the sheet makes room.
        shut();
      } else if (open && event.key === "Escape" && !event.nativeEvent.isComposing) {
        // The focus is not in the sheet, so the key does not pass through it. It goes no further
        // either, or it would close a dialog the field stands in as well.
        event.preventDefault();
        event.stopPropagation();
        shut();
      }
      own.onKeyDown?.(event);
    },
    onBlur: (event) => {
      // The focus went on to something that is neither the field nor the sheet. A press
      // elsewhere is the popover's to handle: it may move no focus at all.
      const to = event.relatedTarget;
      if (open && to && !within(to, anchor) && !within(to, sheet)) shut();
      own.onBlur?.(event);
    },
  });

  return {
    open,
    onOpenChange,
    close: shut,
    setAnchor,
    inputHandlers,
    anchor,
    setSheet,
    opening,
    round,
    back,
  };
}

/**
 * The sheet a date field opens: its calendar and, with times, the boxes for them. It hangs
 * from the whole field. Opened by the calendar button or ArrowDown, the focus goes to the
 * chosen day (or today), so the arrows move from where the date is; opened by a press into
 * the text, it stays in the text (`usePickerSheet`). With `done` it carries a button to close
 * it: a sheet that stays open after a day was picked needs one, most of all on a phone.
 */
export function PickerSheet({
  picker,
  label,
  done = false,
  doneLabel,
  children,
}: {
  picker: PickerSheetState;
  /** Names the sheet for assistive tech: "Datum wählen". */
  label: string;
  done?: boolean;
  /** What the button that closes the sheet says. „Fertig“ unless given. */
  doneLabel?: string;
  children: ReactNode;
}) {
  const { messages } = useLocale();
  const { opening, round, back, setSheet } = picker;
  // The first focus is chosen as the sheet opens, before the field's state knows the element.
  const popup = useRef<HTMLDivElement>(null);
  // One function for every render: a new one would hand the field null and the element again.
  const holdSheet = useCallback(
    (node: HTMLDivElement | null) => {
      popup.current = node;
      setSheet(node);
    },
    [setSheet],
  );
  return (
    <PopoverContent
      anchor={picker.anchor}
      align="start"
      sideOffset={6}
      aria-label={label}
      className="w-auto p-3"
      ref={holdSheet}
      initialFocus={() => (opening === "press" ? false : (firstFocus(popup.current) ?? true))}
      // Only while the focus is still in the sheet, or has fallen to the page: a press on
      // something else that takes the focus keeps it there.
      finalFocus={() => {
        const active = document.activeElement;
        const fallen = active === null || active === document.body;
        return fallen || within(active, popup.current) ? back : false;
      }}
    >
      {/* Mounted afresh on each opening, as when the sheet had gone: a calendar opens on the
          month of the value, also when the sheet comes back while it is still fading out
          after the text was read. */}
      <Fragment key={round}>{children}</Fragment>
      {done && (
        <PopoverClose
          render={
            <Button size="sm" variant="primary" className="self-end">
              {doneLabel ?? messages.picker.done}
            </Button>
          }
        />
      )}
    </PopoverContent>
  );
}

/**
 * A time under the calendar: its name and a small `TimeField`, typed or picked like any other.
 *
 * It stands in a `Field` of its own. The sheet is a popup of the date field, and without that
 * the time's control would join the date's field and take over its label.
 */
export function PickerTime({
  label,
  hourCycle,
  explains = false,
  problem,
  children,
  ...props
}: Pick<
  TimeFieldProps,
  "value" | "onValueChange" | "hourCycle" | "onKeyDown" | "min" | "max" | "disabled" | "placeholder"
> & {
  /** Names the time: "Uhrzeit", "Von", "bis". */
  label: string;
  /**
   * Says under the whole row why the text cannot be used, where no field around the sheet does.
   * The line takes the sheet's width and never widens it.
   */
  explains?: boolean;
  /**
   * With `explains`: why the sheet waits for another time, where the field finds nothing wrong
   * with the one it holds. What the field says of its text comes first.
   */
  problem?: string;
  /** What stands at the end of the time's row: the key that takes the time away. */
  children?: ReactNode;
}) {
  const row = (
    <>
      <FieldLabel className="font-normal text-fg-body">{label}</FieldLabel>
      <TimeField
        size="sm"
        hourCycle={hourCycle}
        className={hourCycle === 12 ? "w-[6.75rem]" : "w-[5.5rem]"}
        {...props}
      />
    </>
  );
  if (!explains) {
    return (
      <>
        <Field className="flex-row items-center gap-2">{row}</Field>
        {children}
      </>
    );
  }
  return (
    <Field invalid={problem === undefined ? undefined : true} className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">{row}</div>
        {children}
      </div>
      <FieldPrimitive.Validity>
        {({ validity }) => (
          <FieldErrorLine
            error={validity.customError ? undefined : problem}
            className="w-0 min-w-full"
          />
        )}
      </FieldPrimitive.Validity>
    </Field>
  );
}

/** The row under the calendar that holds the times, set off by a hairline. */
export const pickerRow =
  "flex items-center justify-between gap-3 border-t border-hairline pt-3 text-control text-fg-body";
