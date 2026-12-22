"use client";

import { type ComponentProps, useLayoutEffect, useRef, useState } from "react";

import { fitName } from "@/components/attachment/kinds";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";

import { cachedMeasure } from "./measure-cache";

/** The computed properties a drawn width depends on, besides the text. */
const drawingProperties = [
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-stretch",
  "font-variant-caps",
  "font-variant-numeric",
  "font-variant-ligatures",
  "font-feature-settings",
  "font-variation-settings",
  "font-kerning",
  "letter-spacing",
  "word-spacing",
  "text-transform",
];

/**
 * How a text is drawn, as one string a kept width holds for: its computed font and the zoom,
 * which rounds widths anew. A style read, which lays nothing out the way a width read after a
 * write does.
 */
function drawingOf(style: CSSStyleDeclaration): string {
  return JSON.stringify([
    ...drawingProperties.map((name) => style.getPropertyValue(name)),
    window.devicePixelRatio,
  ]);
}

export type MiddleTruncateProps = Omit<ComponentProps<"span">, "children"> & {
  /** The whole text, as it is read out: „Angebot_Kowalski_Herbst.pdf“. */
  text: string;
  /** How many letters before the extension stay after the ellipsis. */
  keep?: number;
};

/**
 * A name too long for its place, cut in its middle with an ellipsis as a file manager cuts it:
 * the extension and the last letters before it stay, „Angebot_Ko…bst.pdf“. Chosen by Justin
 * (2026-11-20) over a cut at the end and over a fade before the extension, which "looks odd".
 * For file names and other names whose end tells them apart; running text ends in a plain
 * ellipsis.
 *
 * It is as wide as the whole text where that fits, and narrower where its place runs out: the
 * cut is measured in the text's own font and worked out again when the place changes. Assistive
 * tech hears the whole text, never the ellipsis.
 */
export function MiddleTruncate({ text, keep = 3, className, ref, ...props }: MiddleTruncateProps) {
  const room = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);
  useLayoutEffect(() => {
    const box = room.current;
    const measuring = probe.current;
    if (!box || !measuring) return;
    let live = true;
    let frame = 0;
    // Measured on the page by an unseen copy in the text's own font: measured on a canvas,
    // the cuts left gaps of up to two letters. Layout pixels, so a part that is still
    // growing in measures at its real size. Each width is kept (`cachedMeasure`): beside a
    // column that eases open the room changes in every frame, and each new measure is a layout.
    const measure = (each: string) => {
      measuring.textContent = each;
      return measuring.offsetWidth;
    };
    const widths = cachedMeasure(measure);
    const style = getComputedStyle(measuring);
    const fit = () => {
      // The room is the whole text's width where it fits, so the whole text is checked against
      // it as it is; a cut keeps a pixel to spare, since a width is read rounded.
      const width = box.clientWidth;
      // Not drawn (under `display: none`): nothing can be measured, and a width of 0 must not
      // be kept. The observer reports again once the box has a size.
      if (box.getClientRects().length === 0) {
        setShown(text);
        return;
      }
      // Read after the room, so a frame lays out once for both.
      widths.drawnWith(drawingOf(style));
      // The whole text is measured afresh: with no pixel to spare, a width rounded at another
      // place on the page could keep a name cut that fits. The cuts' widths are kept.
      setShown(measure(text) <= width ? text : fitName(text, width - 1, widths.measure, keep));
    };
    fit();
    // A new room is fitted in the next frame, not while the observer reports it: the cut it
    // renders would be a change of layout inside the report.
    const refit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    const observer = new ResizeObserver(refit);
    observer.observe(box);
    // The web font changes every width while the computed font stays as it was, so its arrival
    // drops the kept widths: the font still on its way when the text is first drawn (`ready`),
    // and a face first asked for later, another weight or subset of letters (`loadingdone`).
    if (document.fonts && document.fonts.status !== "loaded") {
      void document.fonts.ready.then(() => {
        if (!live) return;
        widths.clear();
        fit();
      });
    }
    const fontsLoaded = () => {
      widths.clear();
      refit();
    };
    document.fonts?.addEventListener("loadingdone", fontsLoaded);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", fontsLoaded);
    };
  }, [text, keep]);
  return (
    <span
      ref={mergeRefs(room, ref)}
      data-slot="middle-truncate"
      className={cn("grid min-w-0 grid-cols-[minmax(0,max-content)]", className)}
      {...props}
    >
      <span aria-hidden className="col-start-1 row-start-1 overflow-hidden whitespace-nowrap">
        {shown}
      </span>
      {/* Unseen: where a cut is measured, as wide as its text. The box around it has no size and
          clips it, so the text takes no room and nothing around the name can be scrolled to it.
          The box stands in the grid: placed `absolute` it would hang off whatever is positioned
          further out, past a scrolling box between the two. */}
      <span
        aria-hidden
        className="invisible col-start-1 row-start-1 block size-0 overflow-hidden whitespace-nowrap"
      >
        <span ref={probe} className="block w-max" />
      </span>
      {/* Unseen, the whole text: it gives the room its width. */}
      <span
        aria-hidden
        className="invisible col-start-1 row-start-1 h-0 overflow-hidden whitespace-nowrap"
      >
        {text}
      </span>
      {/* Read out whole: the cut text would be heard with its ellipsis. In the grid as well, and
          not `absolute` as `sr-only` has it, for the same reason; the margins take its one pixel
          out of the name's size. */}
      <span className="sr-only static col-start-1 row-start-1 m-0 -me-px -mb-px">{text}</span>
    </span>
  );
}
