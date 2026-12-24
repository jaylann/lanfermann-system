"use client";

import { createContext, type ReactNode, useContext } from "react";

import type { IconSvgElement } from "@/components/icon/icon";

/** One thing a `PromptInputOption` can be set to: a style, a project. */
export interface PromptInputChoice {
  value: string;
  /** Its name, in the list and on its chip. */
  label: string;
  /** What it is for, in a line under its name in the list. */
  description?: string;
  /** Before its name, in the list and on its chip; the option's own `icon` on the chip without one. */
  icon?: IconSvgElement;
  /** Or a picture of its own in place of the symbol (a project's mark), drawn at 16px. */
  mark?: ReactNode;
}

/**
 * Something that can be added to a prompt besides its text, and usually is not: the style of an
 * image, the project a call counts for. It is `null` until it is set.
 */
export interface PromptInputOption {
  id: string;
  /** What it is, as a noun: „Stil“, „Projekt“. */
  label: string;
  /** Its symbol, in the + menu and on the chip of a choice that has no picture of its own. */
  icon: IconSvgElement;
  /** The choice that is set, or `null` for none. */
  value: string | null;
  onValueChange: (value: string | null) => void;
  choices: readonly PromptInputChoice[];
  /** How none reads in the list: „Ohne Stil“, with a line on what that means if it helps. */
  none: { label: string; description?: string };
  /** A heading over the choices, for what choosing one does: „Kosten zählen für“. */
  heading?: string;
}

export type PromptContextValue = {
  value: string;
  setValue: (value: string) => void;
  running: boolean;
  disabled: boolean;
  canSend: boolean;
  touchOnly: boolean;
  textareaId: string;
  /** The + key, where the focus goes when the chip that had it is taken away. */
  menuId: string;
  send: () => void;
  stop: () => void;
  addFiles: (files: readonly File[]) => void;
  accept?: string;
  /** What can be added besides the text: the + menu lists it, the chips show what is set. */
  options: readonly PromptInputOption[];
  /** The prompt's attachments say how many there are, and how the last is taken away. */
  setAttachments: (count: number, removeLast: (() => void) | undefined) => void;
  removeLast: () => boolean;
  focusText: () => void;
};

export const PromptContext = createContext<PromptContextValue | null>(null);

/** Whether the row has no room for the chips, which are then counted on the + key (fit-row.ts). */
export const ChipsCounted = createContext(false);

export function usePrompt(part: string) {
  const context = useContext(PromptContext);
  if (!context) throw new Error(`${part} belongs inside a PromptInput.`);
  return context;
}

/** The choice an option is set to, or `undefined` for none (or one that is gone since). */
export function choiceOf(option: PromptInputOption): PromptInputChoice | undefined {
  return option.value === null
    ? undefined
    : option.choices.find((choice) => choice.value === option.value);
}
