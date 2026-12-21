"use client";

import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { useMasked } from "./mask-context";
import { MaskedGlyphs } from "./masked-glyphs";

export type MaskedProps = ComponentProps<"span"> & {
  /**
   * Whether what it holds is hidden. Left out, it follows the nearest `MaskProvider`; `false`
   * keeps it shown under a provider that masks.
   */
  masked?: boolean;
  /** What assistive tech hears in the place of the value: „Ausgeblendet“ unless given. */
  label?: string;
  /** How many glyphs stand for it: six, whatever it holds, so their width gives nothing away. */
  length?: number;
  /**
   * What stays beside the glyphs, after them: a unit or a currency sign that says what kind of
   * value is hidden and nothing of its size („€“, „%“). Write the space before it yourself.
   */
  unit?: ReactNode;
};

/**
 * A value that can be hidden while someone else watches the screen: a name, an address, an
 * amount written as text. Masked, a row of glyphs stands in its place, always the same number of
 * them, and what it holds is not drawn at all: it is in no element, no `title` and no label, and
 * assistive tech hears that something is hidden. It keeps its line, so nothing around it moves
 * up or down; its width is the glyphs'.
 *
 * A number is a `RollingNumber`, which takes `masked` itself and turns its digits into the glyphs.
 * Switch many at once with a `MaskProvider`.
 *
 * What is handed to it from a Server Component still travels in the page's payload. Where a
 * value must not leave the server, do not render it there.
 */
export function Masked({
  masked: maskedProp,
  label,
  length,
  unit,
  className,
  children,
  ...props
}: MaskedProps) {
  const masked = useMasked(maskedProp);
  const { messages } = useLocale();
  // The change is drawn in one frame and fades in over the next ones.
  const [drawn, setDrawn] = useState(masked);
  const [swapping, setSwapping] = useState(false);
  const frame = useRef(0);
  if (drawn !== masked) {
    setDrawn(masked);
    setSwapping(true);
  }
  useEffect(() => {
    if (!swapping) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => setSwapping(false));
    });
    return () => cancelAnimationFrame(frame.current);
  }, [swapping]);

  return (
    <span
      data-slot="masked"
      data-masked={masked ? "" : undefined}
      data-swapping={swapping ? "" : undefined}
      className={cn(masked && "inline-flex whitespace-nowrap", className)}
      {...props}
    >
      {masked ? (
        <>
          <span className="sr-only">{label ?? messages.masked.hidden}</span>
          <MaskedGlyphs count={length} />
          {unit === undefined ? null : <span aria-hidden>{unit}</span>}
        </>
      ) : (
        children
      )}
    </span>
  );
}
