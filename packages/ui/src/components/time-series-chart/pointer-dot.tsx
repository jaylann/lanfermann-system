"use client";

import { useState } from "react";

import {
  forcedBox,
  forcedDotRing,
  forcedPointerDot,
  type MarkInk,
} from "@/internal/chart/forced-colors";
import { lane, laneAt } from "@/internal/chart/lane";
import { cn } from "@/lib/cn";

/**
 * The pointer's dot on a line. At a point without a value (`up` is null) it goes on with the
 * crosshair, unseen, at the height it was last seen at; the next value finds it under the pointer,
 * where it fades in at its new height instead of gliding there from the old one.
 */
export function PointerDot({
  x,
  up,
  color,
  forced,
  inked = false,
}: {
  x: number;
  up: number | null;
  color: string;
  forced: MarkInk;
  /** In forced colours in its line's own ink, where the highlight is the colour of another line. */
  inked?: boolean;
}) {
  const [stood, setStood] = useState({ up: up ?? 0, seen: up !== null, glides: false });
  // Compared while rendering, as React asks for state that follows a prop.
  if (up === null ? stood.seen : !stood.seen || stood.up !== up) {
    setStood(up === null ? { ...stood, seen: false } : { up, seen: true, glides: stood.seen });
  }
  return (
    <div className={cn(lane, "chart-follow")} style={laneAt(x)}>
      <div className={cn(lane, stood.glides && "chart-follow")} style={laneAt(undefined, stood.up)}>
        {/* A flat dot with a ring of the ground, so it stays clear where it crosses another line
            (Justin, 2026-11-20). Forced colours drop the ring: there a dot on a line of a forced
            colour is the highlight. */}
        <span
          data-slot="time-series-chart-dot"
          className={cn(
            "absolute right-0 bottom-0 size-2.5 translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-(--surface-below) transition-opacity",
            stood.seen ? "opacity-100 spring-snap" : "opacity-0 spring-leave",
            (inked ? forcedBox : forcedPointerDot)[forced],
            forcedDotRing,
          )}
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}
