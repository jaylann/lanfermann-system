"use client";

import { type RefObject, useEffect, useRef } from "react";

import type { Scrub } from "@/internal/chart/group";
import { sameMark } from "@/internal/chart/mark-pointer";

/**
 * A mark over the plot that was tapped is read until the next touch elsewhere, or on itself: a scrub
 * ends as the finger lifts, but what a mark says is longer than a glance.
 */
export function useKeptMark(
  scrub: Scrub | null,
  finger: RefObject<number | null>,
  within: RefObject<HTMLElement | null>,
  hide: () => void,
) {
  const kept = scrub?.shown && scrub.touch ? scrub.mark : undefined;
  // What was already read when the finger went down.
  const before = useRef<readonly number[] | undefined>(undefined);
  useEffect(() => {
    if (!kept) return;
    const leave = (event: PointerEvent) => {
      if (finger.current === null && !within.current?.contains(event.target as Node)) hide();
    };
    document.addEventListener("pointerdown", leave);
    return () => document.removeEventListener("pointerdown", leave);
  });
  return {
    /** Told as a finger goes down. */
    press: () => void (before.current = kept),
    /** Whether what is read stays as the finger lifts. */
    stays: (event: { type: string }) =>
      event.type === "pointerup" && kept !== undefined && !sameMark(before.current, kept),
  };
}
