"use client";

import { useState } from "react";

import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";

import type { DatabaseOption } from "./types";

export type OptionSymbolProps = {
  option: Pick<DatabaseOption, "icon" | "src">;
  /** `chip` (the default): 16px for a picture, a 14px drawing. `mark`: 14px, a calendar entry's. */
  size?: "chip" | "mark";
  className?: string;
};

/**
 * What stands before an option's word: its picture (`src`, a project's app icon) or its drawn
 * symbol (`icon`). A picture is shown whole in a square box, in its own shape and colours. One
 * that does not load gives way to the option's `icon`, or to nothing, in the same box: the word
 * keeps its place. An option with neither draws nothing.
 *
 * Decoration to assistive tech: the word beside it names the option.
 */
export function OptionSymbol({ option, size = "chip", className }: OptionSymbolProps) {
  // The address that failed, so a new address gets its own try.
  const [failed, setFailed] = useState<string | null>(null);
  const { src, icon } = option;
  const box = size === "chip" ? "size-4" : "size-3.5";
  if (src === undefined) {
    return icon ? (
      <Icon
        icon={icon}
        size={14}
        data-slot="database-view-option-icon"
        className={cn("shrink-0", className)}
      />
    ) : null;
  }
  return (
    <span
      aria-hidden
      data-slot="database-view-option-picture"
      data-failed={failed === src ? "" : undefined}
      className={cn("flex shrink-0 items-center justify-center", box, className)}
    >
      {failed === src ? (
        icon && <Icon icon={icon} size={14} data-slot="database-view-option-icon" />
      ) : (
        <img
          // A new address is a new picture: the old one must not stand while it loads.
          key={src}
          src={src}
          alt=""
          // The host is not ours: it is not told which page asked.
          referrerPolicy="no-referrer"
          decoding="async"
          draggable={false}
          className="size-full object-contain"
          onError={() => setFailed(src)}
          // One that failed before React was listening (a server-rendered page) says so here.
          ref={(image) => {
            if (image?.complete && image.naturalWidth === 0) setFailed(src);
          }}
        />
      )}
    </span>
  );
}
