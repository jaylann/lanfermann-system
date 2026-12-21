import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

import { OptionSymbol } from "./option-symbol";
import type { DatabaseOption, DatabaseOptionColor, DatabaseOptionPhase } from "./types";

/**
 * The hue of an option as three variables, `--option` (its mark), `--option-soft` (its wash) and
 * `--option-ink` (a word on the wash), for whatever is drawn in it: a chip, a column. Static
 * class names, so they are found at build. They name the `--lf-option-*` tokens, not their
 * `--color-*` aliases: an alias resolves on `:root`, and a chip inside a nested ground (or in a
 * menu that keeps the ground it was opened on) must take that ground's colours.
 */
export const optionHue: Record<DatabaseOptionColor, string> = {
  default:
    "[--option:var(--lf-option-default)] [--option-soft:var(--lf-option-default-soft)] [--option-ink:var(--lf-option-default-ink)]",
  gray: "[--option:var(--lf-option-gray)] [--option-soft:var(--lf-option-gray-soft)] [--option-ink:var(--lf-option-gray-ink)]",
  brown:
    "[--option:var(--lf-option-brown)] [--option-soft:var(--lf-option-brown-soft)] [--option-ink:var(--lf-option-brown-ink)]",
  orange:
    "[--option:var(--lf-option-orange)] [--option-soft:var(--lf-option-orange-soft)] [--option-ink:var(--lf-option-orange-ink)]",
  yellow:
    "[--option:var(--lf-option-yellow)] [--option-soft:var(--lf-option-yellow-soft)] [--option-ink:var(--lf-option-yellow-ink)]",
  green:
    "[--option:var(--lf-option-green)] [--option-soft:var(--lf-option-green-soft)] [--option-ink:var(--lf-option-green-ink)]",
  blue: "[--option:var(--lf-option-blue)] [--option-soft:var(--lf-option-blue-soft)] [--option-ink:var(--lf-option-blue-ink)]",
  purple:
    "[--option:var(--lf-option-purple)] [--option-soft:var(--lf-option-purple-soft)] [--option-ink:var(--lf-option-purple-ink)]",
  pink: "[--option:var(--lf-option-pink)] [--option-soft:var(--lf-option-pink-soft)] [--option-ink:var(--lf-option-pink-ink)]",
  red: "[--option:var(--lf-option-red)] [--option-soft:var(--lf-option-red-soft)] [--option-ink:var(--lf-option-red-ink)]",
};

/**
 * How an option's chip is drawn. `filled` (the default): the pill takes the hue's wash and the
 * word the hue's ink, as Notion's chips do, so a column can be scanned by colour; no dot, only a
 * status's phase keeps its mark. `dot`: a quiet pill with the word in the text colour and the
 * hue as a dot before it, as a `Badge` with `dot`, for a page that wants its options quiet.
 *
 * `wash` is deprecated: the name `filled` had before the word took the hue. It draws `filled`.
 * (TypeScript cannot strike out one value of a union, so the tag stands on the value only.)
 */
export type OptionChipLook =
  | "filled"
  | "dot"
  /** @deprecated Use `"filled"`, which it draws; accepted until the next minor release. */
  | "wash";

/**
 * Where a state stands, in the system's own mark (ring to disc): an open ring for what has not
 * begun, a heavier ring for what is under way, the closed disc for what is done. A plain option
 * is the disc. Drawn in the option's hue (in a filled chip its ink, `--option-mark`), so a
 * change of state closes the ring where it stands.
 */
const phaseMark: Record<DatabaseOptionPhase | "none", string> = {
  todo: "mark",
  doing: "mark mark-now",
  done: "mark mark-on",
  none: "mark mark-on",
};

export type StatusMarkProps = {
  phase?: DatabaseOptionPhase;
  className?: string;
};

/** The mark of an option: its hue's dot, or for a status the ring of where it stands. */
export function StatusMark({ phase, className }: StatusMarkProps) {
  return (
    <span
      aria-hidden
      data-slot="database-view-mark"
      data-phase={phase}
      className={cn(
        phaseMark[phase ?? "none"],
        "[--mark-fill:var(--option-mark,var(--option))] [--mark-ring:var(--option-mark,var(--option))]",
        className,
      )}
    />
  );
}

export type OptionChipProps = Omit<ComponentProps<"span">, "children"> & {
  option: DatabaseOption;
  look?: OptionChipLook;
};

/**
 * The pill of an option („In Arbeit“): its mark, if it has one, and its word. The look gives its
 * colours; the start's padding depends on the mark.
 */
const optionChipShape =
  "inline-flex h-[1.375rem] max-w-full min-w-0 shrink-0 items-center gap-1.5 rounded-sm pe-2 text-sm font-medium whitespace-nowrap inset-ring inset-ring-current/12 forced-colors:outline";

/**
 * Each look's face. A filled chip's wash and word ease when an option changes, as a status does
 * on a card; its mark is drawn in the ink.
 */
const filled =
  "bg-(--option-soft) text-(--option-ink) [--option-mark:var(--option-ink)] transition-[background-color,color] spring-settle";
const faces: Record<OptionChipLook, string> = {
  filled,
  dot: "bg-surface-quiet text-fg-body",
  wash: filled,
};

/**
 * One option as a chip: a status, a select's value, one of a multi-select's. The word carries
 * it; the hue and, for a status, the mark help, and the option's own symbol where it has one
 * (a drawing in the word's colour, or its picture in its own). Filled, the hue is said once, by the wash and the word's ink: only a
 * status's phase keeps its mark, and the symbol stands first. In the dot look every option has
 * its dot, then the symbol.
 */
export function OptionChip({ option, look = "filled", className, ...props }: OptionChipProps) {
  const marked = look === "dot" || Boolean(option.phase);
  return (
    <span
      data-slot="database-view-option"
      data-color={option.color ?? "default"}
      className={cn(
        optionChipShape,
        // A mark or a symbol at the start sits closer to the edge than a word does.
        // A picture fills its box to the edge, so it stands a little closer still.
        option.src && !marked ? "ps-1" : marked || option.icon ? "ps-1.5" : "ps-2",
        faces[look],
        optionHue[option.color ?? "default"],
        className,
      )}
      {...props}
    >
      {marked && <StatusMark phase={option.phase} />}
      <OptionSymbol option={option} />
      <span className="truncate">{option.label}</span>
    </span>
  );
}
