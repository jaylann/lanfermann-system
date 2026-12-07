"use client";

import { type CSSProperties, useLayoutEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/cn";

import { BAR_WIDTH, barsOf, type WaveformBar } from "./peaks";

/** Custom properties as an inline style. */
const vars = (properties: Record<`--${string}`, string | number>) => properties as CSSProperties;

/** The drawing's size in CSS pixels, measured, so a bar is as wide on a phone as on a desktop. */
type Size = { width: number; height: number };

/** The bars of one layer, in one colour. */
function Bars({ bars, size, className }: { bars: WaveformBar[]; size: Size; className: string }) {
  return (
    <svg
      aria-hidden
      width={size.width}
      height={size.height}
      viewBox={`0 0 ${size.width} ${size.height}`}
      // Time runs the page's way: in a right-to-left page the clip starts at the right.
      className={cn("absolute inset-0 forced-color-adjust-none rtl:-scale-x-100", className)}
    >
      {bars.map((bar, index) => (
        <rect
          key={index}
          x={bar.x}
          y={bar.y}
          width={BAR_WIDTH}
          height={bar.height}
          rx={BAR_WIDTH / 2}
        />
      ))}
    </svg>
  );
}

/**
 * The scrubber's look when the player has a clip's `peaks`: the waveform in the place of the
 * trough, the played part in the accent and the rest in the quiet series grey. It is only a
 * drawing inside the `SliderControl`; pressing, dragging, the keys and what is said all stay the
 * slider's, so a waveform and a plain trough seek alike.
 *
 * It is as tall as the control and spans the way the slider's thumb centre can go (the control
 * less half a thumb at each end), so the played edge stands where Base UI puts the value under a
 * pointer. That edge is a window that rides in a lane moved by `--p`, the played share, with the
 * bars inside it moved back by as much: both are `slider-travels`, so the edge glides, chases
 * and stands still exactly as the plain fill does (`PlayerControls` decides which). Nothing
 * else moves.
 *
 * The bars are drawn to the measured size, so nothing is drawn before the first layout (on the
 * server). In forced colours the played bars are `Highlight` and the rest `GrayText`.
 */
export function Waveform({ peaks, place }: { peaks: readonly number[]; place: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const take = (width: number, height: number) =>
      setSize((was) => (was.width === width && was.height === height ? was : { width, height }));
    // Measured once before the first paint, then on every resize.
    take(element.clientWidth, element.clientHeight);
    const observer = new ResizeObserver(([entry]) => {
      if (entry) take(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const bars = useMemo(() => barsOf(peaks, size.width, size.height), [peaks, size]);

  return (
    <span
      ref={box}
      aria-hidden
      data-slot="player-controls-waveform"
      // In the slider's track, which is a trough's height: the drawing takes the control's.
      className="pointer-events-none absolute start-[calc(var(--slider-thumb)/2)] end-[calc(var(--slider-thumb)/2)] top-1/2 h-(--control-md) -translate-y-1/2"
      style={vars({ "--p": Math.min(1, Math.max(0, place)) })}
    >
      {bars.length > 0 ? (
        <>
          <Bars
            bars={bars}
            size={size}
            className="fill-series-muted forced-colors:fill-[GrayText]"
          />
          <span
            data-slot="player-controls-waveform-played"
            className="absolute inset-0 [translate:calc(var(--slider-dir)*(var(--p)-1)*100%)] overflow-hidden slider-travels"
          >
            <span className="absolute inset-0 [translate:calc(var(--slider-dir)*(1-var(--p))*100%)] slider-travels">
              <Bars
                bars={bars}
                size={size}
                className="fill-accent forced-colors:fill-[Highlight]"
              />
            </span>
          </span>
        </>
      ) : null}
    </span>
  );
}
