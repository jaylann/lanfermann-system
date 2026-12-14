import type { ReactNode } from "react";

import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { drawn } from "@/internal/drawn";

/*
 * The pictures before the label of a choice in a list (a `Select`, a `SectionSelect`): its own
 * marks (a company's logo in its own colours, a coloured tile) or else its symbol. Each picture
 * stands in a square of the icon's size, 2px apart, and the column is as wide as the most any
 * option of the list carries, so every label starts in one line (DESIGN.md, "Select pictures").
 * Server-safe.
 */

/** The space between two pictures of one option, in px. */
const pictureGap = 2;

/** An option's marks as a list: several given as an array, one, or none. */
function marksOf(mark: ReactNode): readonly ReactNode[] {
  if (Array.isArray(mark)) return (mark as readonly ReactNode[]).filter((entry) => drawn(entry));
  return drawn(mark) ? [mark] : [];
}

/** How many pictures stand before an option's label: its marks, else its icon. */
export function pictureCount(mark: ReactNode, icon: IconSvgElement | undefined): number {
  return marksOf(mark).length || (icon ? 1 : 0);
}

/** How many pictures wide a list's column is: the most any of its options carries. */
export function pictureColumn(
  options: ReadonlyArray<{ mark?: ReactNode; icon?: IconSvgElement }>,
): number {
  return Math.max(0, ...options.map((option) => pictureCount(option.mark, option.icon)));
}

/**
 * The column before a label: the option's marks, each in a square of `size`, or its icon. It is
 * at least as wide as `column` pictures, so the label of an option with fewer starts in the same
 * line as the others. Nothing where no option carries a picture. Decoration: the label names
 * the option.
 */
export function Pictures({
  mark,
  icon,
  column,
  size,
  slot,
  className,
}: {
  mark: ReactNode;
  icon: IconSvgElement | undefined;
  /** The most pictures any option of the list carries. */
  column: number;
  /** The side of one picture's square, in px: the icon's size. */
  size: number;
  slot: string;
  /** For the icon's colour; a mark keeps its own. */
  className?: string;
}): ReactNode {
  const marks = marksOf(mark);
  const count = Math.max(column, pictureCount(mark, icon));
  if (count === 0) return null;
  return (
    <span
      data-slot={slot}
      aria-hidden
      className="flex shrink-0 items-center"
      style={{ gap: pictureGap, minWidth: count * size + (count - 1) * pictureGap }}
    >
      {marks.length > 0
        ? marks.map((picture, index) => (
            <span
              key={index}
              className="flex shrink-0 items-center justify-center"
              style={{ width: size, height: size }}
            >
              {picture}
            </span>
          ))
        : icon && <Icon icon={icon} size={size} className={className} />}
    </span>
  );
}
