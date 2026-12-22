"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field";
import {
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
  createContext,
  type FocusEvent,
  type ReactNode,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  bareControl,
  fieldShell,
  fieldShellSize,
  type FieldSize,
  focusFieldControl,
} from "@/internal/field";
import { FieldActionsContext, FieldWordsContext } from "@/internal/field-context";
import { MinusGlyph, PlusGlyph } from "@/internal/glyphs";
import { numberMarks, type NumberReading, takeEdit } from "@/internal/number-text";
import { renderAs } from "@/internal/render-as";
import { cn, mergeClassName } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

export type NumberFieldProps = NumberFieldPrimitive.Root.Props & {
  /** The size of the field, from the density. */
  size?: FieldSize;
  /**
   * Whether a typed number outside `min` and `max` stays as it was typed, for the `Field` around
   * it to refuse in words. `true` by default inside a `Field`; outside one, where nothing could
   * say so, a typed number is set to the nearest limit, as it is with `false`.
   */
  allowOutOfRange?: boolean;
};

/**
 * A field for a number: a price, a quantity, a share. It formats what was typed when the field
 * is left, steps with the arrow keys (Shift for ten, Alt for a tenth) and keeps the value a
 * `number`, never a string to parse.
 *
 * Put a `NumberFieldInput` inside. Around it go, as needed, an `InputGroupAddon` for a unit that
 * Intl cannot format ("Std.", "Stück") and the two steppers: `NumberFieldDecrement` before the
 * input, `NumberFieldIncrement` after it. Currency and percent come from
 * `format`, which puts the sign into the text: `format={{ style: "currency", currency: "EUR" }}`.
 *
 * Always pass `locale` (`"de-DE"`): without it the field formats in the locale of whatever runs
 * it, and the server's is not the browser's.
 *
 * Inside a `Field`, a typed number outside `min` and `max` stays as it was typed. When the field
 * is left, the `Field` refuses it and its `FieldError` (give it one) says what it takes, in the
 * caller's words (`outOfRangeMessage`) or with the limits; `onValueChange` and `onValueCommitted`
 * report such a number as it is. The arrow keys and the steppers stop at the limits. Without a
 * `Field`, or with `allowOutOfRange={false}`, a typed number is set to the nearest limit instead.
 *
 * A point and a comma are read as whoever typed them meant them: in German "1.500" is one and a
 * half thousand, "1.5" one and a half and "0.125" an eighth; in English "1,500", "1,5" and
 * "0,125" are.
 */
export function NumberField({
  className,
  size = "md",
  allowOutOfRange,
  inputRef,
  onValueCommitted,
  children,
  ...props
}: NumberFieldProps) {
  const { min, max, step, locale, format } = props;
  useLimitWords({ min, max, step, locale, format });

  // The number input Base UI keeps for the form: the browser judges the limits on it.
  const formInput = useRef<HTMLInputElement>(null);
  // Without dependencies a caller's callback would be handed it again with every render.
  useImperativeHandle<HTMLInputElement | null, HTMLInputElement | null>(
    inputRef,
    () => formInput.current,
    [],
  );
  const field = useContext(FieldActionsContext);
  const [refusals, setRefusals] = useState(0);
  useEffect(() => {
    const input = formInput.current;
    if (refusals === 0 || !input?.willValidate) return;
    if (input.validity.rangeUnderflow || input.validity.rangeOverflow) field?.current?.validate();
  }, [refusals, field]);

  const written = useMemo(() => ({ locale, format }), [locale, format]);
  return (
    <NumberFieldPrimitive.Root
      data-slot="number-field"
      data-size={size}
      // `relative`, so the browser's own validation bubble points at the field.
      className={mergeClassName("relative w-full min-w-0", className)}
      allowOutOfRange={allowOutOfRange ?? field !== null}
      inputRef={formInput}
      onValueCommitted={(value, details) => {
        onValueCommitted?.(value, details);
        // Looked at in an effect, once the value is in the form's input.
        if (value !== null && (value < (min ?? value) || value > (max ?? value))) {
          setRefusals((count) => count + 1);
        }
      }}
      {...props}
    >
      <NumberFieldPrimitive.Group
        data-slot="number-field-group"
        className={cn(fieldShell, fieldShellSize[size])}
        onMouseDown={focusFieldControl}
      >
        <WrittenContext value={written}>{children}</WrittenContext>
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  );
}

type Written = Pick<NumberFieldPrimitive.Root.Props, "locale" | "format">;

/** How the field writes its number: what its input needs to read one. */
const WrittenContext = createContext<Written>({ locale: undefined, format: undefined });

/** Tells the `Field` around it what a number outside the limits, or between two steps, is told. */
function useLimitWords({
  min,
  max,
  step = 1,
  locale,
  format,
}: Pick<NumberFieldPrimitive.Root.Props, "min" | "max" | "step"> & Written) {
  const { messages } = useLocale();
  const setWords = useContext(FieldWordsContext)?.setWords;
  const words = messages.numberField;
  const write = (value: number) =>
    formatNumber(value, {
      ...format,
      // Left out, it is the runtime's, as Base UI writes the field's own number.
      locale: locale ?? [],
      notation: "standard",
      // A limit in full, whatever the field rounds to, and without the zeros of a whole one.
      maximumFractionDigits: 20,
      trailingZeroDisplay: "stripIfInteger",
      // The field's own (prices to five centimes) is only valid with as few digits as it has.
      roundingIncrement: 1,
    });

  const range =
    min !== undefined && max !== undefined
      ? words.limits.between(write(min), write(max))
      : min !== undefined
        ? words.limits.from(write(min))
        : max !== undefined
          ? words.limits.until(write(max))
          : undefined;
  // The browser counts the steps from `min`, and without one lets every number through.
  const steps =
    step === "any" || min === undefined
      ? undefined
      : step === 1 && Number.isInteger(min) && format?.style !== "percent"
        ? words.whole
        : Number.isInteger(Number((min / step).toPrecision(12)))
          ? words.step(write(step))
          : words.stepFrom(write(step), write(min));

  useEffect(() => {
    if (!setWords || (range === undefined && steps === undefined)) return;
    setWords({ range, step: steps });
    return () => setWords(null);
  }, [setWords, range, steps]);
}

/**
 * The typed value: set right, in tabular digits, so amounts line up from field to field. Between
 * two steppers it is centred instead.
 */
export function NumberFieldInput({
  className,
  render,
  onChange,
  onPaste,
  ...props
}: NumberFieldPrimitive.Input.Props) {
  const { messages } = useLocale();
  const { locale, format } = useContext(WrittenContext);
  // What was typed, where Base UI was given another text to read: the field shows this one.
  const [typed, setTyped] = useState<NumberReading | null>(null);
  const caret = useRef<{ input: HTMLInputElement; at: number } | null>(null);
  // After Base UI's own effect, which puts the caret behind the text it was handed.
  useLayoutEffect(() => {
    caret.current?.input.setSelectionRange(caret.current.at, caret.current.at);
    caret.current = null;
  });

  /** Base UI's props for the input, told of each change in a text it reads as it was meant. */
  const reading = (base: ComponentProps<"input">): ComponentProps<"input"> => {
    const text = String(base.value ?? "");
    const own = typed?.read === text ? typed : null;
    const before = own ? own.shown : text;
    const formatted = own === null;

    const change = (event: ChangeEvent<HTMLInputElement>) => {
      const marks = numberMarks(locale, format);
      if (!marks) return base.onChange?.(event);
      const input = event.currentTarget;
      const at = input.selectionStart ?? input.value.length;
      const inserted = insertedBy(event.nativeEvent, input.value.slice(0, at));
      const reading = takeEdit({ after: input.value, caret: at, inserted, formatted }, marks);
      // Not taken: React puts the text before it back.
      if (!reading) return;
      setTyped(reading);
      if (reading.shown !== input.value) caret.current = { input, at: reading.caret };
      base.onChange?.(told(event, { value: reading.read }));
    };

    const paste = (event: ClipboardEvent<HTMLInputElement>) => {
      const marks = numberMarks(locale, format);
      const input = event.currentTarget;
      if (!marks || input.readOnly || input.disabled) return base.onPaste?.(event);
      const inserted = event.clipboardData.getData("text/plain");
      const start = input.selectionStart ?? before.length;
      const after = before.slice(0, start) + inserted + before.slice(input.selectionEnd ?? start);
      const at = start + inserted.length;
      const reading = takeEdit({ after, caret: at, inserted, formatted }, marks);
      if (!reading) return event.preventDefault();
      setTyped(reading);
      caret.current = { input, at: reading.caret };
      // As if the whole text had been pasted over the one before it.
      const over = { selectionStart: 0, selectionEnd: text.length };
      base.onPaste?.(told(event, over, { clipboardData: { getData: () => reading.read } }));
    };

    return {
      ...base,
      value: before,
      ...mergeProps<"input">({ onChange: change, onPaste: paste }, { onChange, onPaste }),
      onBlur: (event: FocusEvent<HTMLInputElement>) => {
        setTyped(null);
        base.onBlur?.(event);
      },
    };
  };

  return (
    <NumberFieldPrimitive.Input
      data-slot="number-field-input"
      data-field-control=""
      // What a screen reader says the field is, in the provider's language: Base UI's own word
      // is always English ("Number field").
      aria-roledescription={messages.numberField.role}
      className={mergeClassName(
        [
          bareControl,
          "text-right tabular-nums",
          "group-has-[[data-slot=number-field-decrement]:first-child]/field:text-center",
        ],
        className,
      )}
      render={(base: ComponentProps<"input">, state) => (
        <TypedUntilRewritten typed={typed} text={String(base.value ?? "")} forget={setTyped}>
          {typeof render === "function"
            ? render(reading(base), state)
            : renderAs("input", render, { ...reading(base) })}
        </TypedUntilRewritten>
      )}
      {...props}
    />
  );
}

/**
 * Forgets what was typed once Base UI has written another text (a step, a value from outside).
 * Kept, it would come back when the number does, over the field's own way of writing it. Drawn
 * inside Base UI's input, since only that is drawn anew when its text changes.
 */
function TypedUntilRewritten({
  typed,
  text,
  forget,
  children,
}: {
  typed: NumberReading | null;
  text: string;
  forget: (typed: null) => void;
  children: ReactNode;
}) {
  const rewritten = typed !== null && typed.read !== text;
  useLayoutEffect(() => {
    if (rewritten) forget(null);
  }, [rewritten, forget]);
  return children;
}

/** What a change put in before the caret, or `null` where that is not said: an autofill, an undo. */
function insertedBy(event: Event, beforeCaret: string): string | null {
  if (!(event instanceof InputEvent)) return null;
  if (event.inputType.startsWith("delete")) return "";
  return event.data !== null && beforeCaret.endsWith(event.data) ? event.data : null;
}

/**
 * The same event, but for what Base UI reads off it: the input's text and selection, and what
 * the clipboard holds. The event itself, which the caller's handlers get, stays as it is.
 */
function told<E extends ChangeEvent<HTMLInputElement> | ClipboardEvent<HTMLInputElement>>(
  event: E,
  input: Partial<Pick<HTMLInputElement, "value" | "selectionStart" | "selectionEnd">>,
  more?: { clipboardData: Pick<DataTransfer, "getData"> },
): E {
  // Base UI reads nothing else of the two, so the smaller objects stand in for them.
  return Object.assign(Object.create(event), { currentTarget: input, ...more }) as E;
}

/**
 * A stepper is a quiet segment of the field, divided from its neighbour by a hairline. The glyph
 * dips when pressed and seats back (`seat`); holding the button repeats the step.
 */
const stepper = [
  "relative flex h-full w-[calc(var(--field-height)-4px)] shrink-0 items-center justify-center border-hairline text-fg-muted select-none first:rounded-l-[inherit] first:border-r not-first:border-l last:rounded-r-[inherit] touch-target",
  "hover:bg-hover hover:text-fg active:bg-hover",
  "[&>svg]:transition-[scale] [&>svg]:spring-seat active:[&>svg]:scale-[0.82] active:[&>svg]:spring-snap motion-reduce:active:[&>svg]:scale-100",
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
  "data-disabled:pointer-events-none data-disabled:text-on-disabled",
].join(" ");

/**
 * Steps the value down. Steppers are an option, for small counts that are stepped more often
 * than typed (a quantity); an amount of money does not get them.
 */
export function NumberFieldDecrement({
  className,
  children,
  ...props
}: NumberFieldPrimitive.Decrement.Props) {
  const { messages } = useLocale();
  return (
    <NumberFieldPrimitive.Decrement
      data-slot="number-field-decrement"
      aria-label={messages.numberField.decrement}
      className={mergeClassName(stepper, className)}
      {...props}
    >
      {children ?? <MinusGlyph />}
    </NumberFieldPrimitive.Decrement>
  );
}

/** Steps the value up. See `NumberFieldDecrement`. */
export function NumberFieldIncrement({
  className,
  children,
  ...props
}: NumberFieldPrimitive.Increment.Props) {
  const { messages } = useLocale();
  return (
    <NumberFieldPrimitive.Increment
      data-slot="number-field-increment"
      aria-label={messages.numberField.increment}
      className={mergeClassName(stepper, className)}
      {...props}
    >
      {children ?? <PlusGlyph />}
    </NumberFieldPrimitive.Increment>
  );
}
