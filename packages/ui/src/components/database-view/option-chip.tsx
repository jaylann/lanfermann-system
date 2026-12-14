import type { ComponentProps } from "react";

import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";

import type { DatabaseOption, DatabaseOptionColor, DatabaseOptionPhase } from "./types";

/**
 * The hue of an option as two variables, `--option` (its mark) and `--option-soft` (its wash),
 * for whatever is drawn in it: a chip, a column. Static class names, so they are found at build.
 */
export const optionHue: Record<DatabaseOptionColor, string> = {
  default:
    "[--option:var(--color-option-default)] [--option-soft:var(--color-option-default-soft)]",
  gray: "[--option:var(--color-option-gray)] [--option-soft:var(--color-option-gray-soft)]",
  brown: "[--option:var(--color-option-brown)] [--option-soft:var(--color-option-brown-soft)]",
  orange: "[--option:var(--color-option-orange)] [--option-soft:var(--color-option-orange-soft)]",
  yellow: "[--option:var(--color-option-yellow)] [--option-soft:var(--color-option-yellow-soft)]",
  green: "[--option:var(--color-option-green)] [--option-soft:var(--color-option-green-soft)]",
  blue: "[--option:var(--color-option-blue)] [--option-soft:var(--color-option-blue-soft)]",
  purple: "[--option:var(--color-option-purple)] [--option-soft:var(--color-option-purple-soft)]",
  pink: "[--option:var(--color-option-pink)] [--option-soft:var(--color-option-pink-soft)]",
  red: "[--option:var(--color-option-red)] [--option-soft:var(--color-option-red-soft)]",
};

/**
 * How an option's chip is drawn. `dot`: a quiet pill with the hue as a dot before the word, as
 * a `Badge` with `dot`. `wash`: the pill takes the hue's soft wash, as Notion's chips do.
 */
export type OptionChipLook = "dot" | "wash";

/**
 * Where a state stands, in the system's own mark (ring to disc): an open ring for what has not
 * begun, a heavier ring for what is under way, the closed disc for what is done. A plain option
 * is the disc. Drawn in the option's hue, so a change of state closes the ring where it stands.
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
        "[--mark-fill:var(--option)] [--mark-ring:var(--option)]",
        className,
      )}
    />
  );
}

export type OptionChipProps = Omit<ComponentProps<"span">, "children"> & {
  option: DatabaseOption;
  look?: OptionChipLook;
};

/** The pill of an option („In Arbeit“): its mark and its word, the word in the text colour. */
export const optionChipShape =
  "inline-flex h-[1.375rem] max-w-full min-w-0 shrink-0 items-center gap-1.5 rounded-sm ps-1.5 pe-2 text-sm font-medium whitespace-nowrap text-fg-body inset-ring inset-ring-current/12 forced-colors:outline";

/** Each look's face. The wash eases when an option changes, as a status does on a card. */
const faces: Record<OptionChipLook, string> = {
  dot: "bg-surface-quiet",
  wash: "bg-(--option-soft) transition-[background-color] spring-settle",
};

/**
 * One option as a chip: a status, a select's value, one of a multi-select's. The word carries
 * it; the hue and, for a status, the mark help, and the option's own symbol where it has one
 * (after the mark, in the word's colour).
 */
export function OptionChip({ option, look = "dot", className, ...props }: OptionChipProps) {
  return (
    <span
      data-slot="database-view-option"
      data-color={option.color ?? "default"}
      className={cn(optionChipShape, faces[look], optionHue[option.color ?? "default"], className)}
      {...props}
    >
      <StatusMark phase={option.phase} />
      {option.icon && <Icon icon={option.icon} size={14} data-slot="database-view-option-icon" />}
      <span className="truncate">{option.label}</span>
    </span>
  );
}
