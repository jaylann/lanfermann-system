"use client";

import { type ComponentProps, useContext, useEffect, useRef, useState } from "react";

import { Input } from "@/components/input/input";
import { FieldActionsContext, FieldWordsContext } from "@/internal/field-context";

export type TypedInputProps = Omit<
  ComponentProps<typeof Input>,
  "value" | "defaultValue" | "onValueChange" | "render" | "type"
> & {
  /** What stands in the field: the typed text, or the value written the way it is read. */
  text: string;
  onTextChange: (text: string) => void;
  /**
   * Typing has ended (the field was left, or Enter was pressed): read the text. Return why it
   * cannot be used, or nothing if it can.
   */
  onCommit: () => string | undefined;
  /** What a form receives under the field's name, whatever the field shows. */
  formValue: string;
  /** Why the current text cannot be used, as last found out; empty when it can. */
  problem: string;
  /** The problem is that the value lies outside the field's limits: the caller may word that. */
  outside?: boolean;
};

/**
 * An input whose text is not its value: it shows "14.11.2026" and submits "2026-11-14". Dates,
 * times and ranges are typed into it.
 *
 * - The text is read when typing ends, never while it goes on: half a date is not a wrong date.
 * - Text that cannot be read stays where it is, to be corrected. The field is flagged at once and
 *   the reason becomes its validation message (`setCustomValidity`), so a `Field` shows it through
 *   its `FieldError`, as soon as the field is left, and a `Form` does not submit.
 * - The name goes to a hidden input that carries the value. A form posted the native way, or to
 *   a Server Action, gets the value under the field's name. `Form` hands the same value to
 *   `onFormSubmit` (it looks for `data-form-value`), where Base UI would report the text.
 *
 * It is the `Field`'s control like any `Input`: label, description and focus on an invalid
 * submit all work as usual. One thing differs: a `validate` on that `Field` is handed what the
 * control holds, which is the text as shown ("14.11.2026"), not the value.
 */
export function TypedInput({
  text,
  onTextChange,
  onCommit,
  formValue,
  problem,
  outside = false,
  onBlur,
  onKeyDown,
  ...props
}: TypedInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const field = useContext(FieldActionsContext);
  const setWords = useContext(FieldWordsContext)?.setWords;
  // What the input's own validity says right now, and what the `Field` was last shown.
  const told = useRef("");
  const shown = useRef("");

  // Whatever changed the problem (typing that ended, a pick in a calendar, a value from outside),
  // the input's own validity follows, and the `Field` around it looks again: its `FieldError`
  // shows the reason, or lets it go, without waiting for the form to be submitted.
  //
  // After every render, and compared with what was last written rather than with the last
  // `problem`: a commit writes the validity at once (below), and what follows in the same event
  // may take the problem back (a time picked from the list, a value the caller does not accept).
  // Then `problem` is what it was, and only the input still says otherwise. Nothing happens on
  // mount, also not when React mounts twice to check the effects.
  useEffect(() => {
    let look = shown.current !== problem;
    if (told.current !== problem) {
      told.current = problem;
      input.current?.setCustomValidity(problem);
      look = true;
    }
    if (look) {
      shown.current = problem;
      field?.current?.validate();
    }
  });

  useEffect(() => {
    if (!outside || !setWords) return;
    setWords({ outside });
    return () => setWords(null);
  }, [outside, setWords]);

  // On commit it has to be in place before Base UI validates, which happens in the same event
  // when the field validates on blur: our handlers run first, an effect would come too late.
  const commit = () => {
    told.current = onCommit() ?? "";
    input.current?.setCustomValidity(told.current);
  };

  return (
    <Input
      autoComplete="off"
      value={text}
      onValueChange={onTextChange}
      onBlur={(event) => {
        commit();
        onBlur?.(event);
      }}
      onKeyDown={(event) => {
        // With a row of its list highlighted (a time field), Enter takes that row: the text
        // typed so far is not what is meant, and must not be read first.
        const takesRow = event.currentTarget.hasAttribute("aria-activedescendant");
        if (event.key === "Enter" && !takesRow) commit();
        onKeyDown?.(event);
      }}
      // Only when there is a problem: an `undefined` here would take away the flag the `Field`
      // sets for reasons of its own (a server error, `invalid`).
      {...(problem ? { "aria-invalid": true, "data-invalid": "" } : null)}
      {...props}
      // Base UI hands over the props of an `<input>`; its type only says "an element".
      render={({ name, ref, ...visible }: ComponentProps<"input">) => (
        <>
          <input
            {...visible}
            ref={(node) => {
              input.current = node;
              if (typeof ref === "function") return ref(node);
              if (ref) ref.current = node;
            }}
          />
          <input
            type="hidden"
            data-form-value=""
            name={name}
            value={formValue}
            disabled={visible.disabled}
            // A field that stands outside its form names it; the value has to go there too.
            form={visible.form}
          />
        </>
      )}
    />
  );
}

export type TypedValueOptions = {
  /** The value as it travels (an ISO string), or `""` for none (controlled). */
  value?: string;
  /** The value at first (uncontrolled). */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /**
   * Reads typed text: the value, or why the text cannot be used (`outside`: it can be read, and
   * lies outside the field's limits). Never called with nothing.
   */
  read: (text: string) => string | { problem: string; outside?: boolean };
  /**
   * Writes a value the way the field shows it, `""` as `""`. Called on every render: what it
   * writes from may change while the value stays, and the text follows.
   */
  show: (value: string) => string;
  /**
   * Names the way `show` writes, where that can change while the field stands (the language of
   * a date). When it does, a value the field holds is written anew, also over text that is
   * being typed: left as it was, that text would be in a format the field no longer reads.
   */
  writtenIn?: string;
  /**
   * Text that is the value as `show` writes it is that value, without reading it. For a field
   * that writes more than it reads (a field of presets alone writes a range given from outside
   * as two dates): left to `read`, leaving the field would empty it.
   */
  keepsShown?: boolean;
};

/**
 * Reports what someone chose to the page that holds it, and stays silent where it already is the
 * page's. Two things are kept for that:
 *
 * - One event can choose twice (typing ends, then a pick), and the second choice is compared with
 *   the first, not with what this render started from.
 * - A page may take a choice later (in a transition, from the address). Until it has, going back
 *   to what it still shows is a choice as well: unsaid, the one under way would win.
 */
export function useReport<Choice>(
  current: Choice | undefined,
  report: ((next: Choice) => void) | undefined,
): (next: Choice) => void {
  const latest = useRef(current);
  const underWay = useRef(current);
  useEffect(() => {
    latest.current = current;
  });
  useEffect(() => {
    underWay.current = current;
  }, [current]);
  return (next) => {
    if (next === latest.current && next === underWay.current) return;
    latest.current = next;
    underWay.current = next;
    report?.(next);
  };
}

/**
 * Text as typed, until it is read; text that cannot be read stays, with the reason, and is
 * `refused` until someone types on.
 */
type Draft = { text: string; problem?: string; outside?: boolean; refused?: boolean };

/**
 * The state behind a `TypedInput`: the value, the text that stands in the field, and what is
 * wrong with that text. Text that cannot be read reports an empty value and stays in the field.
 */
export function useTypedValue({
  value,
  defaultValue,
  onValueChange,
  read,
  show,
  writtenIn,
  keepsShown = false,
}: TypedValueOptions) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  // What was typed and not yet read as a value, and what is wrong with it. Without one the text
  // is the value as `show` writes it now, so it follows whatever `show` writes from: the value,
  // the day, the name a page gives a range. Kept in one piece on purpose: a text and a problem in
  // states of their own were each set again to what they were when the field was left, and React
  // replays such an update over a value that arrives in a transition.
  const [draft, setDraft] = useState<Draft | null>(null);
  const written = show(current);
  const text = draft ? draft.text : written;

  // A value that came from outside (a controlled field was given another): show it.
  const [shown, setShown] = useState(current);
  if (shown !== current) {
    setShown(current);
    setDraft(null);
  }

  // The way it is written changed under a value (the page switched its language): write it again.
  // Text that could not be read has no value to write and stays to be corrected.
  const [way, setWay] = useState(writtenIn);
  if (way !== writtenIn) {
    setWay(writtenIn);
    if (current !== "") setDraft(null);
  }

  const change = useReport(current, (next: string) => {
    if (value === undefined) setInner(next);
    setShown(next);
    onValueChange?.(next);
  });

  return {
    value: current,
    text,
    /** The value as the field writes it: the text, unless something was typed over it. */
    written,
    /**
     * Typing goes on. What was wrong with the text stays said until it is read again; text that
     * is what the field showed anyway is no longer typed.
     */
    setText: (next: string) =>
      setDraft((before) =>
        next === written && !before?.problem ? null : { ...before, text: next, refused: false },
      ),
    problem: draft?.problem ?? "",
    outside: draft?.outside ?? false,
    /** The text could not be read, and nobody has typed since: its commit was told already. */
    refused: draft?.refused ?? false,
    /** A value that was chosen, not typed: from a calendar, an arrow key. */
    set: (next: string) => {
      setDraft(null);
      change(next);
    },
    /**
     * A value read while typing goes on, because the text is already whole (the sixth digit of
     * a colour): it is reported, and the text stays as it was typed until typing ends.
     */
    take: (next: string) => {
      setDraft((before) => before && { text: before.text });
      change(next);
    },
    /** Typing has ended. Returns why the text cannot be used, or nothing. */
    commit: (): string | undefined => {
      const blank = text.trim() === "";
      if (!blank && keepsShown && text === written) {
        setDraft(null);
        return undefined;
      }
      const result = blank ? "" : read(text);
      if (typeof result !== "string") {
        setDraft({ text, ...result, refused: true });
        change("");
        return result.problem;
      }
      setDraft(null);
      // Untouched text that is the value chooses nothing, also while another is under way.
      if (draft !== null || result !== current) change(result);
      return undefined;
    },
  };
}
