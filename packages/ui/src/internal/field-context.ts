"use client";

import { createContext, type RefObject } from "react";

/**
 * True inside a wrapper that wears the field look (`InputGroup`). An `Input` rendered there goes
 * bare, so there is one `Input` for both cases.
 */
export const FieldShellContext = createContext(false);

/**
 * True around an `InputGroup` that stands between two keys of a `ButtonGroup` (a
 * `DateRangeField` with `steps`): it then takes the joined look. Said explicitly, not read off
 * the group's context, which reaches through portals into any dialog or menu a key opens.
 */
export const FieldJoinContext = createContext(false);

/**
 * The surrounding `Field`'s actions: `current.validate()` checks its control now, whatever its
 * `validationMode`. A control that finds out for itself that its text cannot be used (a date
 * field) calls it, so the reason is shown as soon as it is known and not only once the form is
 * submitted. A ref, so reading it never re-renders anything. `null` outside a `Field`.
 */
export const FieldActionsContext = createContext<RefObject<{ validate: () => void } | null> | null>(
  null,
);

/**
 * Whether the surrounding `Field` is disabled. Base UI tells its own controls; a part of ours
 * that stands beside the control (the button that opens a date field's calendar) asks here.
 */
export const FieldDisabledContext = createContext(false);

/** What a control tells the error line of its `Field` about its limits. */
export type ControlWords = {
  /**
   * The value is outside the limits and the control has refused it itself, with a message of its
   * own (a date, a time): no flag of the browser's says so, and the caller's words go first.
   */
  outside?: boolean;
  /** For a number under the least or over the greatest, where the caller gave no words. */
  range?: string;
  /** For a number between two steps. */
  step?: string;
};

/**
 * What the parts of a `Field` need to word its error line: its name (a `Form`'s `errors` are
 * matched by it) and the words of the control in it, which the control sets. `null` outside a
 * `Field`.
 */
export const FieldWordsContext = createContext<{
  name: string | undefined;
  words: ControlWords | null;
  setWords: (words: ControlWords | null) => void;
} | null>(null);

/**
 * What a `Form` tells its fields besides what Base UI does, so that a refused field has its
 * message before it takes the focus (see `Form`). `null` outside one.
 */
export const FormMessagesContext = createContext<{
  /** True while the form asks its fields for their messages ahead of Base UI's own submit. */
  asking: RefObject<boolean>;
  /** The server's errors, in the moment before Base UI has them. */
  arriving: Record<string, string | string[]> | undefined;
} | null>(null);
