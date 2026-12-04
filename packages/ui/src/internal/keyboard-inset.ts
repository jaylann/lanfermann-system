"use client";

import { type RefObject, useEffect } from "react";

/** The parts of the visual viewport the keyboard is read from. */
export type ViewportMeasure = {
  /** The layout viewport's height: `window.innerHeight`. */
  layoutHeight: number;
  /** The visual viewport's height and how far it is panned down (`visualViewport`). */
  height: number;
  offsetTop: number;
  /** Pinch zoom. */
  scale: number;
};

/**
 * How much of the layout viewport's foot the on-screen keyboard covers, in px: what lies below
 * the visible part of the page. Zoomed in by a pinch, the visible part is smaller for another
 * reason and nothing is lifted.
 */
export function keyboardInset({ layoutHeight, height, offsetTop, scale }: ViewportMeasure): number {
  if (scale > 1.01) return 0;
  return Math.max(0, Math.round(layoutHeight - (height + offsetTop)));
}

/**
 * Writes `--keyboard-inset` on the element while `active`: how much of the window's foot the
 * on-screen keyboard covers, for a part docked there that is typed into (`dock-keyboard` lifts
 * it). Measured in a frame after the visual viewport says it changed, and never through React,
 * so nothing renders while the keyboard moves. `data-following` says the change came from
 * panning, which the part follows without a spring.
 *
 * Chrome on Android resizes only the visual viewport as well, so the same reading holds; a page
 * that asks for `interactive-widget=resizes-content` has no inset at all. iOS reports the
 * keyboard once it has arrived, not while it slides.
 */
export function useKeyboardInset(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const element = ref.current;
    const viewport = typeof window === "undefined" ? undefined : window.visualViewport;
    if (!element || !viewport || !active) return;
    let frame = 0;
    let following = false;
    const write = () => {
      frame = 0;
      const inset = keyboardInset({
        layoutHeight: window.innerHeight,
        height: viewport.height,
        offsetTop: viewport.offsetTop,
        scale: viewport.scale,
      });
      if (inset > 0) element.style.setProperty("--keyboard-inset", `${inset}px`);
      else element.style.removeProperty("--keyboard-inset");
      element.toggleAttribute("data-following", following);
    };
    const resized = () => {
      following = false;
      frame ||= requestAnimationFrame(write);
    };
    const panned = () => {
      following = true;
      frame ||= requestAnimationFrame(write);
    };
    write();
    viewport.addEventListener("resize", resized);
    viewport.addEventListener("scroll", panned);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", resized);
      viewport.removeEventListener("scroll", panned);
      element.style.removeProperty("--keyboard-inset");
      element.removeAttribute("data-following");
    };
  }, [ref, active]);
}
