"use client";

import { useRef } from "react";

import { Icon } from "@/components/icon/icon";
import { usePictureLoad } from "@/internal/picture-load";
import { cn } from "@/lib/cn";

import type { DatabaseOption } from "./types";

export type OptionSymbolProps = {
  option: Pick<DatabaseOption, "icon" | "src" | "srcDark" | "srcTone">;
  /** `chip` (the default): 16px for a picture, a 14px drawing. `mark`: 14px, a calendar entry's. */
  size?: "chip" | "mark";
  className?: string;
};

/** `src` as a CSS `url()`: whatever would end the string is written as an escape. */
export function cssUrl(src: string): string {
  return `url("${src.replace(/["\\\n\r\f]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `)}")`;
}

type PictureProps = {
  src: string;
  mono: boolean;
  icon: DatabaseOption["icon"];
  className: string;
};

/**
 * One picture of an option in its square box: in its own colours, or (`mono`) as a shape in the
 * colour of the text around it. A shape is an `<svg>` cut out by the picture, not a box with a
 * ground of its own: forced colours paint every ground in the canvas's colour and leave a drawing
 * the text's. The picture then stands beside it unseen, since a mask does not say that it failed
 * to load.
 */
function Picture({ src, mono, icon, className }: PictureProps) {
  const image = useRef<HTMLImageElement>(null);
  const { status, onError } = usePictureLoad(image, src);
  const failed = status === "failed";
  return (
    <span
      aria-hidden
      data-slot="database-view-option-picture"
      data-failed={failed ? "" : undefined}
      className={cn("flex shrink-0 items-center justify-center", className)}
    >
      {failed && icon && <Icon icon={icon} size={14} data-slot="database-view-option-icon" />}
      {!failed && mono && (
        <svg
          data-slot="database-view-option-shape"
          className="size-full"
          style={{ mask: `${cssUrl(src)} center / contain no-repeat` }}
        >
          <rect width="100%" height="100%" fill="currentColor" />
        </svg>
      )}
      {!failed && (
        <img
          // A new address is a new picture: the old one must not stand while it loads.
          key={src}
          ref={image}
          src={src}
          alt=""
          // The host is not ours: it is not told which page asked.
          referrerPolicy="no-referrer"
          // A mask is loaded only where its host allows it: this one asks in the same way.
          crossOrigin={mono ? "anonymous" : undefined}
          hidden={mono}
          decoding="async"
          draggable={false}
          className={mono ? undefined : "size-full object-contain"}
          onError={onError}
        />
      )}
    </span>
  );
}

/**
 * What stands before an option's word: its picture (`src`, a project's app icon) or its drawn
 * symbol (`icon`). A picture is shown whole in a square box, in its own shape and colours; with a
 * `srcDark` that one on a dark ground, and with `srcTone="mono"` its shape in the word's colour.
 * One that does not load gives way to the option's `icon`, or to nothing, in the same box: the
 * word keeps its place. An option with neither draws nothing.
 *
 * Decoration to assistive tech: the word beside it names the option.
 */
export function OptionSymbol({ option, size = "chip", className }: OptionSymbolProps) {
  const { srcTone, icon } = option;
  // An address left empty is none: a browser loads nothing for it, and says nothing either.
  const src = option.src || undefined;
  const srcDark = option.srcDark || undefined;
  const mono = srcTone === "mono";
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
  if (mono || srcDark === undefined) {
    return <Picture src={src} mono={mono} icon={icon} className={cn(box, className)} />;
  }
  return (
    // Two versions stand in one place, and the ground shows one (`picture.css`).
    <span
      data-slot="database-view-option-pictures"
      className={cn("grid shrink-0 *:col-start-1 *:row-start-1", className)}
    >
      <Picture src={src} mono={false} icon={icon} className={cn(box, "picture-on-light")} />
      <Picture src={srcDark} mono={false} icon={icon} className={cn(box, "picture-on-dark")} />
    </span>
  );
}
