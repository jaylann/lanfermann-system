"use client";

import { Globe02Icon, SearchAddIcon } from "@hugeicons/core-free-icons";
import type { ComponentProps } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";

import { wholeFromClasses, type WorldMapWholeFrom } from "./whole-from";

type Words = { wholeMap: string; framedMap: string };

/** One of the two things the key says: what a press shows. */
function Face({
  to,
  words,
  className,
}: {
  to: "world" | "frame";
  words: Words;
  className?: string;
}) {
  return (
    <span className={cn("col-start-1 row-start-1 flex w-max items-center gap-x-1.5", className)}>
      <Icon icon={to === "world" ? Globe02Icon : SearchAddIcon} size={14} />
      {/* Beside the scale there is room for the word from a phone of 360px on; below, its icon. */}
      <span className="sr-only @[17.4rem]/map:not-sr-only">
        {to === "world" ? words.wholeMap : words.framedMap}
      </span>
    </span>
  );
}

/**
 * The key from the part of the world the map is framed on to the whole world, and back. As wide as
 * the longer of its two words, so nothing around it moves when it changes.
 */
export function MapKey({
  whole,
  words,
  ...props
}: Pick<ComponentProps<typeof Button>, "className" | "onClick" | "onPointerDown"> & {
  /** Whether the whole world is shown, or from which width of the map's own on. */
  whole: boolean | WorldMapWholeFrom;
  words: Words;
}) {
  // CSS alone knows the width. The word that is not meant is unseen, and not there for assistive tech.
  const { toWorld, toFrame } =
    typeof whole === "string"
      ? wholeFromClasses[whole]
      : { toWorld: whole && "invisible", toFrame: !whole && "invisible" };
  return (
    <Button variant="quiet" size="sm" {...props}>
      <span className="grid">
        <Face to="world" words={words} className={toWorld || undefined} />
        <Face to="frame" words={words} className={toFrame || undefined} />
      </span>
    </Button>
  );
}
