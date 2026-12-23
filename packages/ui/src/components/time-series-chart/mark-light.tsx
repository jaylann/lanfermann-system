"use client";

import { type CSSProperties, useEffect, useState } from "react";

import { forcedPointer } from "@/internal/chart/forced-colors";
import { lane, laneAt } from "@/internal/chart/lane";
import { cn } from "@/lib/cn";

/** The days being read that something happened on, and where the line stands on each. */
export type Lit = {
  /** What is lit: another key is another light. */
  key: string;
  /** Its colour: the line's, or the one its markers share. */
  color: string;
  /** From left to right; `up` is the line's height as a share, null where it has no value. */
  days: readonly { x: number; up: number | null }[];
};

/** How far the light reaches past its first and last day, in px (`chart-light`). */
const SIDE = 18;

function Beam({ lit, glow, leaving = false }: { lit: Lit; glow: boolean; leaving?: boolean }) {
  const first = lit.days[0]!.x;
  const last = lit.days.at(-1)!.x;
  return (
    <div
      className={cn(
        lane,
        "transition-opacity",
        leaving
          ? "opacity-0 spring-leave starting:opacity-100"
          : "spring-settle starting:opacity-0",
      )}
      style={{ "--mark": lit.color } as CSSProperties}
    >
      {glow && (
        // One light over all days of a mark: one each would be twice as strong where two meet.
        <div className={lane} style={laneAt(last)}>
          <div
            data-slot="time-series-chart-light"
            className="absolute -top-1.5 bottom-0 chart-light"
            style={{ right: -SIDE, width: `calc(${(last - first) * 100}% + ${2 * SIDE}px)` }}
          />
        </div>
      )}
      {lit.days.map(({ x, up }) => (
        <div key={x} className={lane} style={laneAt(x)}>
          {/* From under the mark to the line, in its colour; on to the foot as the crosshair is. */}
          <span
            className={cn(
              "absolute -top-0.5 right-0 w-px translate-x-1/2 bg-(--mark) opacity-70",
              !leaving &&
                "origin-top transition-[scale] spring-settle motion-safe:starting:scale-y-0",
              forcedPointer,
            )}
            style={{ height: up === null ? "calc(100% + 2px)" : `calc(${(1 - up) * 100}% + 2px)` }}
          />
          {/* Under several days the lines to the foot would be a grid: one has it, as a crosshair. */}
          {up !== null && lit.days.length === 1 && (
            <span
              className={cn(
                "absolute right-0 bottom-0 w-px translate-x-1/2 bg-line opacity-60",
                forcedPointer,
              )}
              style={{ height: `${up * 100}%` }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * The light on what is being read, under the lines: it falls from a mark over the plot onto its
 * days, with a line down to each one's point. It takes the crosshair's place there. When the
 * reader goes on, the old light goes out where it stood while the next one comes up.
 */
export function MarkLight({
  lit,
  glow = true,
  className,
}: {
  lit: Lit | null;
  /** Off where a band already lights the point (`crosshair="band"`). */
  glow?: boolean;
  className?: string;
}) {
  const [shown, setShown] = useState<{ now: Lit | null; gone: Lit | null }>({
    now: lit,
    gone: null,
  });
  // Compared while rendering, as React asks for state that follows a prop.
  if (lit?.key !== shown.now?.key) setShown({ now: lit, gone: shown.now });
  const { gone } = shown;
  useEffect(() => {
    if (!gone) return;
    const timer = window.setTimeout(
      () => setShown((old) => (old.gone === gone ? { ...old, gone: null } : old)),
      400,
    );
    return () => window.clearTimeout(timer);
  }, [gone]);
  if (!lit && !gone) return null;
  return (
    <div aria-hidden className={cn(lane, className)}>
      {gone && <Beam key={`gone-${gone.key}`} lit={gone} glow={glow} leaving />}
      {lit && <Beam key={lit.key} lit={lit} glow={glow} />}
    </div>
  );
}
