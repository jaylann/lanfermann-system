"use client";

import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { signedFormat } from "@/internal/chart/steps";
import { usualPaint } from "@/internal/chart/usual";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import type { TimelineResultProps } from "./timeline-result";

type TimelineFigureProps = Pick<
  TimelineResultProps,
  "format" | "better" | "colors" | "masked" | "locale"
> & { value: number };

/** The figure of a `TimelineResult`: the one part of it that has to know the language and the mask. */
export function TimelineFigure({
  value,
  format,
  better,
  colors,
  masked: maskedProp,
  locale,
}: TimelineFigureProps) {
  const { messages, tag } = useLocale();
  const masked = useMasked(maskedProp);
  const language = locale ?? tag;
  const write = signedFormat(language, format);
  // What is written as a nought is neither good news nor bad.
  const even = write(value) === write(0);
  return (
    <span
      data-slot="timeline-value"
      className={cn(
        "text-lg leading-6 font-medium whitespace-nowrap",
        !even && usualPaint(value < 0 ? "less" : "more", better, colors).text,
      )}
    >
      {masked ? (
        <>
          {/* Which way it went stays, or the colour alone would say it. */}
          {!even && (value < 0 ? "−" : "+")}
          <MaskedValue unit={maskUnit(language, format)} />
          <span className="sr-only">{messages.masked.hidden}</span>
        </>
      ) : (
        write(value)
      )}
    </span>
  );
}
