"use client";

import { createContext, type ReactNode, use, useLayoutEffect, useRef } from "react";

import { watchWords, type WordChange } from "@/internal/word-change";
import { cn } from "@/lib/cn";

/**
 * How the words of every `EaseWidth` below give way when they change. Internal, not part of the
 * library: only the board story that puts the three side by side sets it, so the two Justin does
 * not pick can be deleted without changing what the library exports (DESIGN.md, „Button
 * word change“).
 */
export const WordChangeContext = createContext<WordChange>("letters");

/** The states of the label (`data-word`, set by `watchWords`) for each way of changing words. */
const wordLooks: Record<WordChange, string> = {
  shift:
    "data-[word=from]:translate-y-(--motion-enter-offset) data-[word=in]:translate-y-0 data-[word=in]:transition-[opacity,translate] data-[word=out]:transition-opacity",
  // Under reduced motion the filter never changes, so only the opacity transitions.
  blur: "data-[word=from]:motion-safe:blur-(--word-blur) data-[word=in]:motion-safe:blur-[0px] data-[word=out]:motion-safe:blur-(--word-blur) data-[word=in]:transition-[opacity,filter] data-[word=out]:transition-[opacity,filter]",
  letters: "data-[word=in]:transition-opacity data-[word=out]:transition-opacity",
};

/**
 * Content whose box eases to its new width when it changes, instead of jumping: the label of a
 * button that now says something else („Vorjahr zeigen“, then „Dieses Jahr zeigen“). The
 * content keeps its natural width and stays centred; while the box is narrower it is cut at both
 * sides, so a longer label is uncovered from the middle out. At rest the box is exactly the
 * content's width.
 *
 * The width is read from a `ResizeObserver`, which gives the size before any transform, so a
 * button pressed down to its press scale is not measured small. Until it has been read (on the
 * server, before the first paint) the box is `auto`, the same width; only later changes ease.
 * Like the `CopyPill`'s words it eases `width` on `glide`: a size change, once, never under a
 * finger, and without a bounce that would cut into the label.
 *
 * The words change smoothly as well (`watchWords`): the old ones are drawn a moment longer in a
 * layer over the label, hidden from assistive tech, which reads only the label as it is now.
 */
export function EaseWidth({ children, className }: { children: ReactNode; className?: string }) {
  const way = use(WordChangeContext);
  const box = useRef<HTMLSpanElement>(null);
  const content = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const outer = box.current;
    const inner = content.current;
    if (!outer || !inner) return;
    const watch = new ResizeObserver(([entry]) => {
      const width = entry?.borderBoxSize[0]?.inlineSize ?? inner.offsetWidth;
      // The label and the 0.5rem the box reaches into the padding on either side.
      outer.style.setProperty("--ease-width", `calc(${width}px + 1rem)`);
    });
    watch.observe(inner);
    return () => watch.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!content.current || !layer.current) return;
    return watchWords(content.current, layer.current, way);
  }, [way]);
  return (
    <span
      ref={box}
      data-slot="ease-width"
      className={cn(
        "relative inline-flex w-[var(--ease-width,auto)] justify-center gap-[inherit] overflow-x-clip transition-[width] spring-glide motion-reduce:transition-none",
        // How far a word blurs as it goes and comes (`blur`).
        "[--word-blur:4px]",
        // The box reaches 0.5rem into the padding on either side, and fades out there: at rest
        // the fade lies where nothing is drawn, while it is narrower than the label it softens
        // the cut instead of slicing letters. Up and down the mask is not cut to the box
        // (`no-clip`; it repeats there), so a word that rises or blurs keeps its descenders and
        // its halo.
        "-mx-2 [mask-image:linear-gradient(to_right,transparent,#000_0.5rem,#000_calc(100%-0.5rem),transparent)] [mask-clip:no-clip] px-2",
      )}
    >
      <span
        ref={content}
        className={cn(
          "inline-flex shrink-0 items-center gap-[inherit] whitespace-nowrap",
          "data-[word=from]:opacity-0 data-[word=hidden]:opacity-0 data-[word=in]:spring-settle data-[word=out]:opacity-0 data-[word=out]:spring-leave",
          wordLooks[way],
          className,
        )}
      >
        {children}
      </span>
      {/* The words that are leaving (`watchWords` draws them; React keeps it empty). */}
      <span
        ref={layer}
        aria-hidden
        data-slot="ease-width-leaving"
        className="pointer-events-none absolute inset-0 gap-[inherit] select-none"
      />
    </span>
  );
}
