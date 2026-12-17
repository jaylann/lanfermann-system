/**
 * Sample data and helpers the `TokenField` stories share: the values a workflow's step can read,
 * how they are drawn, a field that keeps its own text, and the caret and value helpers of the
 * play functions. For stories only.
 */
import {
  AiMagicIcon,
  Calendar03Icon,
  Mail01Icon,
  Notification01Icon,
  StarIcon,
  TextIcon,
  TranslateIcon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { type ReactNode, useEffect, useRef, useState } from "react";

import type { IconSvgElement } from "@/components/icon/icon";

import {
  TokenField,
  type TokenFieldOption,
  type TokenFieldProps,
  type TokenFieldToken,
} from "./token-field";

/** Values from earlier steps of a workflow, as a template reads them. */
export const PATTERN = /\{\{[^{}\n]*\}\}/g;

const GROUP_ICONS: Record<string, IconSvgElement> = {
  "Neue Bewertung": Notification01Icon,
  Übersetzen: TranslateIcon,
  "Antwort entwerfen": AiMagicIcon,
  Kunde: UserIcon,
  Bestellung: Mail01Icon,
};

export const OPTIONS: TokenFieldOption[] = [
  {
    value: "{{trigger.stars}}",
    label: "Sterne",
    group: "Neue Bewertung",
    icon: StarIcon,
    hint: "Zahl",
  },
  {
    value: "{{trigger.title}}",
    label: "Titel",
    group: "Neue Bewertung",
    icon: TextIcon,
    hint: "Text",
  },
  {
    value: "{{trigger.text}}",
    label: "Bewertungstext",
    group: "Neue Bewertung",
    icon: TextIcon,
    hint: "Text",
  },
  {
    value: "{{trigger.author}}",
    label: "Verfasser",
    group: "Neue Bewertung",
    icon: UserIcon,
    hint: "Text",
    keywords: ["Name", "Autor"],
  },
  {
    value: "{{trigger.date}}",
    label: "Datum",
    group: "Neue Bewertung",
    icon: Calendar03Icon,
    hint: "Datum",
  },
  {
    value: "{{steps.translate.text}}",
    label: "Übersetzung",
    group: "Übersetzen",
    icon: TranslateIcon,
    hint: "Text",
  },
  {
    value: "{{steps.draft.text}}",
    label: "Entwurf der Antwort",
    group: "Antwort entwerfen",
    icon: AiMagicIcon,
    hint: "Text",
  },
];

/** A long list: what a workflow of several steps can read. */
export const MANY_OPTIONS: TokenFieldOption[] = [
  ...OPTIONS,
  { value: "{{steps.customer.name}}", label: "Name", group: "Kunde", icon: UserIcon, hint: "Text" },
  {
    value: "{{steps.customer.email}}",
    label: "E-Mail",
    group: "Kunde",
    icon: Mail01Icon,
    hint: "Text",
  },
  {
    value: "{{steps.customer.company}}",
    label: "Firma",
    group: "Kunde",
    icon: TextIcon,
    hint: "Text",
  },
  { value: "{{steps.customer.city}}", label: "Ort", group: "Kunde", icon: TextIcon, hint: "Text" },
  {
    value: "{{steps.customer.phone}}",
    label: "Telefon",
    group: "Kunde",
    icon: TextIcon,
    hint: "Text",
  },
  {
    value: "{{steps.order.number}}",
    label: "Bestellnummer",
    group: "Bestellung",
    icon: TextIcon,
    hint: "Text",
  },
  {
    value: "{{steps.order.total}}",
    label: "Betrag",
    group: "Bestellung",
    icon: TextIcon,
    hint: "Zahl",
  },
  {
    value: "{{steps.order.date}}",
    label: "Bestelldatum",
    group: "Bestellung",
    icon: Calendar03Icon,
    hint: "Datum",
  },
  {
    value: "{{steps.order.status}}",
    label: "Status",
    group: "Bestellung",
    icon: TextIcon,
    hint: "Text",
  },
  {
    value: "{{steps.order.address}}",
    label: "Lieferadresse",
    group: "Bestellung",
    icon: TextIcon,
    hint: "Text",
  },
];

/** How the workflow draws a value: its step and its name, or a warning where it reads nothing. */
export function renderToken(raw: string): TokenFieldToken {
  const option = MANY_OPTIONS.find((candidate) => candidate.value === raw);
  if (!option) {
    return {
      label: raw.slice(2, -2),
      tone: "warning",
      title: "Diesen Wert gibt es nicht mehr. Wählen Sie einen anderen.",
    };
  }
  const group = option.group ?? "";
  return {
    label: `${group} › ${option.label}`,
    icon: GROUP_ICONS[group],
    title: raw,
  };
}

export const PROMPT =
  "Schreibe eine kurze, freundliche Antwort auf diese Bewertung mit {{trigger.stars}} von 5 Sternen.\n\nTitel: {{trigger.title}}\nText: {{trigger.text}}\n\nSprich {{trigger.author}} mit Namen an. Nutze die Übersetzung aus {{steps.alt.text}}, falls es sie gibt.";

export type ControlledProps = Omit<
  TokenFieldProps,
  "value" | "onValueChange" | "pattern" | "renderToken"
> & {
  initial?: string;
  onValueChange?: (next: string) => void;
  /** What the page makes of a change before it keeps it: a rule that rewrites or refuses. */
  keep?: (next: string, before: string) => string;
};

/** A field that keeps its own text, as a page would. */
export function Controlled({ initial = "", onValueChange, keep, ...props }: ControlledProps) {
  const [value, setValue] = useState(initial);
  return (
    <TokenField
      aria-label="Anweisung"
      options={OPTIONS}
      {...props}
      pattern={PATTERN}
      renderToken={renderToken}
      value={value}
      onValueChange={(next) => {
        setValue((before) => (keep ? keep(next, before) : next));
        onValueChange?.(next);
      }}
    />
  );
}

/**
 * Types into the field once it is drawn, through the browser's own editing, as a keyboard
 * would: for the stories that show the open list in a still picture.
 */
export function Typed({ text, children }: { text: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const field = box.current?.querySelector<HTMLElement>('[data-slot="token-field-control"]');
    if (!field) return;
    field.focus();
    caretToEnd(field);
    for (const character of text) document.execCommand("insertText", false, character);
  }, [text]);
  return <div ref={box}>{children}</div>;
}

/** Puts the caret at the end of the field's text, before its unseen last break. */
export function caretToEnd(field: HTMLElement): void {
  const selection = document.getSelection();
  const last = field.lastChild;
  const at = last?.nodeName === "BR" ? field.childNodes.length - 1 : field.childNodes.length;
  selection?.collapse(field, at);
}

/** Puts the caret right after a chip. */
export function caretAfter(chip: Element): void {
  const host = chip.closest("[data-token]");
  if (!host?.parentNode) return;
  const index = Array.from(host.parentNode.childNodes).indexOf(host);
  document.getSelection()?.collapse(host.parentNode, index + 1);
}

/** The text the field says it holds: what its form value carries. */
export function valueOf(canvasElement: HTMLElement, index = 0): string {
  const inputs = canvasElement.querySelectorAll<HTMLInputElement>('input[type="hidden"]');
  return inputs[index]?.value ?? "";
}
