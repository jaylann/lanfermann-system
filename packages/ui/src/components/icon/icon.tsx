import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { SVGProps } from "react";

import { forcedInk } from "@/internal/forced-colors";
import { cn } from "@/lib/cn";

export type { IconSvgElement };

export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref" | "stroke" | "strokeWidth"> & {
  /** An icon from `@hugeicons/core-free-icons`, e.g. `Search01Icon`. */
  icon: IconSvgElement;
  /** Edge length in px. 14 in small controls, 16 in default ones, 18 in large ones. */
  size?: number;
  /**
   * Stroke in real pixels, in place of the default share of the size (`STROKE_SHARE`). Rarely
   * needed: the default already grows and shrinks with the icon.
   */
  stroke?: number;
  /** An accessible name. Without it the icon is decorative and hidden from assistive tech. */
  label?: string;
};

/**
 * An icon's stroke as a share of its size: 7.5%, so 0.9px at 12, 1.2px at 16, 1.5px at 20 and
 * 2.4px at 32. Every size is the same drawing scaled, and an icon carries the weight of the
 * text beside it as that text's stems grow with its size (Justin, 2026-12-15, over a fixed
 * 1.5px, which made small icons heavy and large ones thin).
 */
export const STROKE_SHARE = 0.075;

/**
 * The one way icons enter the system. It pins what makes the set look like ours: a stroke that
 * is the same share of the icon at every size (`STROKE_SHARE`), `currentColor`, and no layout
 * shift (the icon never shrinks in a flex row). Icons take the text colour of their context and
 * are never Indigo on their own. In forced colours an icon is always in the colour of the text
 * around it, whatever class it was given (`forcedInk`).
 */
export function Icon({ icon, size = 16, stroke, label, className, ...props }: IconProps) {
  return (
    <HugeiconsIcon
      data-slot="icon"
      icon={icon}
      size={size}
      // Hugeicons draws on a 24px grid: the share is the same width there at every size, and a
      // `stroke` in real pixels is scaled onto it.
      strokeWidth={stroke === undefined ? STROKE_SHARE * 24 : (stroke * 24) / size}
      color="currentColor"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("shrink-0", forcedInk, className)}
      {...props}
    />
  );
}
