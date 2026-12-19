"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";

import { cn } from "@/lib/cn";

import {
  clampPaneWidth,
  isResetKey,
  lengthInRem,
  type PaneBounds,
  widestPane,
  widthAfterKey,
} from "./pane-width";

/** What makes the pane of a `DetailPaneLayout` one the reader resizes. All widths in rem. */
export type DetailPaneResize = {
  /** How narrow the reader may make the pane. */
  min: number;
  /** How wide the reader may make the pane. */
  max: number;
  /**
   * How wide the content beside the pane stays at least, however narrow the window: the pane
   * gives way first, and takes the reader's width back when the window widens.
   */
  room: number;
  /**
   * The width, where the app holds it. `undefined` is the pane's own width
   * (`--detail-pane-width`). Name the key, even with `undefined`, and answer `onWidthChange`.
   */
  width?: number;
  /** Where the width starts when the layout holds it itself; none: the pane's own. */
  defaultWidth?: number;
  /**
   * The reader has settled on a width (the grip let go, a key, a reset), never while the grip
   * is dragged. `undefined`: reset to the pane's own width. Keep it where the app likes (a
   * cookie, so the server's first paint has the pane as it was left).
   */
  onWidthChange?: (width: number | undefined) => void;
  /** The grip's name for assistive tech, instead of the library's („Breite der Seitenleiste“). */
  label?: string;
};

/** What the grip in front of the pane needs (`PaneGrip`), from `usePaneResize`. */
export type PaneGripProps = {
  label: string;
  width: number;
  bounds: PaneBounds;
  dragging: boolean;
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onReset: () => void;
};

const WIDTH = "--detail-pane-width";
const GAP = "--detail-pane-gap";
/** The pane's own width and its gutter where they cannot be read (a `calc()` of the app's). */
const OWN = 20;
const GUTTER = 1.5;

const remPixels = () =>
  Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

/**
 * The pane's own width in rem: what `--detail-pane-width` says on `layout` without the width
 * the reader set, which is written over it inline. Read and put back in one go, so nothing is
 * drawn in between.
 */
function ownWidth(layout: HTMLElement): number {
  const set = layout.style.getPropertyValue(WIDTH);
  if (set) layout.style.removeProperty(WIDTH);
  const own = lengthInRem(getComputedStyle(layout).getPropertyValue(WIDTH), remPixels());
  if (set) layout.style.setProperty(WIDTH, set);
  return own ?? OWN;
}

/**
 * Whether `layout` is opening or closing its pane right now: its columns' transition runs. A
 * width stepped then would cut that transition short.
 */
function opening(layout: HTMLElement | null): boolean {
  if (layout === null || typeof layout.getAnimations !== "function") return false;
  if (typeof CSSTransition === "undefined") return false;
  return layout
    .getAnimations()
    .some(
      (animation) =>
        animation instanceof CSSTransition &&
        animation.transitionProperty === "grid-template-columns",
    );
}

/**
 * True from a `step()` until two frames later: long enough for the browser to draw one change
 * of `layout`'s columns without their transition, and gone before the next one that should
 * have it.
 */
function useStepped(layout: RefObject<HTMLElement | null>): [boolean, () => void] {
  const [stepped, setStepped] = useState(false);
  const frame = useRef(0);
  const [step] = useState(() => () => {
    // Not while the pane opens or closes: that spring carries the new width with it.
    if (opening(layout.current)) return;
    setStepped(true);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => setStepped(false));
    });
  });
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return [stepped, step];
}

/** A drag of the grip under way. */
type Drag = {
  pointer: number;
  /** Where the pointer went down, and the pane's width then. */
  x: number;
  from: number;
  /** The width the pointer gives now. */
  now: number;
  rem: number;
  /** 1 where the pane stands at the right (the pointer moving left widens it), else -1. */
  sign: number;
  bounds: PaneBounds;
  /** What stood inline on the layout and on the grip before, to put back. */
  inline: string;
  value: string | null;
  text: string | null;
};

/**
 * The width of a pane the reader may resize and its grip's props; without `resize`, nothing.
 * The width is the reader's choice inside `resize`'s bounds, and never so wide that the
 * content beside it in `layout` loses its `room`: a window made narrower narrows the pane with
 * it and the choice comes back when it widens. The server cannot know the window, so a width
 * it was given is capped only once the page has hydrated.
 *
 * While the grip is dragged the width is written on the layout with every move and nothing is
 * rendered; letting go settles it, Escape gives the old one back. `resizing` says the width is
 * changing by a step and not by a spring's worth of travel (a drag, a key, a reset, the
 * window's cap): the layout draws that change at once, since what the pane holds is laid out
 * at its full width at once too.
 */
export function usePaneResize(
  resize: DetailPaneResize | undefined,
  layout: RefObject<HTMLElement | null>,
  defaultLabel: string,
): { style: CSSProperties | undefined; resizing: boolean; grip: PaneGripProps | undefined } {
  const controlled = resize !== undefined && Object.hasOwn(resize, "width");
  const [inner, setInner] = useState(resize?.defaultWidth);
  const chosen = controlled ? resize.width : inner;
  const [own, setOwn] = useState<number>();
  const [widest, setWidest] = useState(Number.POSITIVE_INFINITY);
  const [dragging, setDragging] = useState(false);
  const [stepped, step] = useStepped(layout);
  const drag = useRef<Drag | null>(null);
  // What the window's observer reads: the cap as last measured, the choice as last rendered.
  const seen = useRef({ cap: Number.POSITIVE_INFINITY, chosen });
  useEffect(() => {
    seen.current.chosen = chosen;
  }, [chosen]);

  const { room, min, max } = resize ?? {};
  useEffect(() => {
    const box = layout.current;
    if (room === undefined || min === undefined || max === undefined || box === null) return;
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return;
      const rem = remPixels();
      const gap = lengthInRem(getComputedStyle(box).getPropertyValue(GAP), rem) ?? GUTTER;
      const ownNow = ownWidth(box);
      setOwn(ownNow);
      // The cap, not the layout's width: a resize that keeps it renders nothing again.
      const next = Math.min(max, widestPane(entry.contentRect.width / rem, room, gap));
      const before = seen.current.cap;
      if (next === before) return;
      seen.current.cap = next;
      setWidest(next);
      // A step only where the cap moves the pane: a window resized beside it changes nothing.
      const drawn = (cap: number) =>
        clampPaneWidth(seen.current.chosen ?? ownNow, { min, max: cap });
      if (drawn(next) !== drawn(before)) step();
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [layout, room, min, max, step]);

  if (resize === undefined) return { style: undefined, resizing: false, grip: undefined };

  const bounds = { min: resize.min, max: Math.max(resize.min, Math.min(resize.max, widest)) };
  const base = chosen ?? own;
  const width = base === undefined ? undefined : clampPaneWidth(base, bounds);
  // Written over the pane's own width only where it differs: a pane nobody resized, in a window
  // with room for it, keeps what the stylesheet says.
  const written = width !== undefined && (chosen !== undefined || width !== own);

  const keep = (next: number | undefined) => {
    const kept = next === undefined ? undefined : clampPaneWidth(next, bounds);
    // A key at the window's cap moves nothing: the wider choice it caps stays the reader's.
    if (kept !== undefined && kept === width) return;
    if (kept === undefined && chosen === undefined) return;
    if (!controlled) setInner(kept);
    step();
    resize.onWidthChange?.(kept);
  };

  const end = (grip: HTMLElement, settle: boolean) => {
    const session = drag.current;
    if (session === null) return;
    drag.current = null;
    if (grip.hasPointerCapture?.(session.pointer)) grip.releasePointerCapture(session.pointer);
    // Back to what React wrote: the width it settles on comes with the next render, in the
    // same task, so nothing of this is drawn.
    const box = layout.current;
    if (session.inline) box?.style.setProperty(WIDTH, session.inline);
    else box?.style.removeProperty(WIDTH);
    if (session.value !== null) grip.setAttribute("aria-valuenow", session.value);
    if (session.text !== null) grip.setAttribute("aria-valuetext", session.text);
    setDragging(false);
    if (settle && session.now !== session.from) keep(session.now);
    // The columns stay without their transition until that render is drawn.
    else step();
  };

  return {
    style: written ? ({ [WIDTH]: `${width}rem` } as CSSProperties) : undefined,
    resizing: dragging || stepped,
    grip: {
      label: resize.label ?? defaultLabel,
      width: width ?? bounds.min,
      bounds,
      dragging,
      onPointerDown: (event) => {
        const box = layout.current;
        if (event.button !== 0 || box === null || drag.current !== null) return;
        const grip = event.currentTarget;
        const from = width ?? clampPaneWidth(ownWidth(box), bounds);
        drag.current = {
          pointer: event.pointerId,
          x: event.clientX,
          from,
          now: from,
          rem: remPixels(),
          sign: getComputedStyle(box).direction === "rtl" ? -1 : 1,
          bounds,
          inline: box.style.getPropertyValue(WIDTH),
          value: grip.getAttribute("aria-valuenow"),
          text: grip.getAttribute("aria-valuetext"),
        };
        // Captured, so the drag goes on past the gutter. A pointer the browser does not know
        // (a test's) cannot be: its moves over the grip still count.
        try {
          grip.setPointerCapture(event.pointerId);
        } catch {
          // Nothing to capture.
        }
        setDragging(true);
      },
      onPointerMove: (event) => {
        const session = drag.current;
        const box = layout.current;
        if (session === null || box === null || event.pointerId !== session.pointer) return;
        session.now = clampPaneWidth(
          session.from + (session.sign * (session.x - event.clientX)) / session.rem,
          session.bounds,
        );
        // Written on every move with no transition and no render: the pane follows the hand.
        box.style.setProperty(WIDTH, `${session.now}rem`);
        const grip = event.currentTarget;
        grip.setAttribute("aria-valuenow", String(Math.round(session.now)));
        grip.setAttribute("aria-valuetext", `${Math.round(session.now)} rem`);
      },
      onPointerUp: (event) => {
        if (drag.current?.pointer === event.pointerId) end(event.currentTarget, true);
      },
      onPointerCancel: (event) => {
        if (drag.current?.pointer === event.pointerId) end(event.currentTarget, false);
      },
      onKeyDown: (event) => {
        if (drag.current !== null) {
          // Escape gives the width back as it was before the grip was taken.
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            end(event.currentTarget, false);
          }
          return;
        }
        if (width === undefined) return;
        const reset = isResetKey(event);
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        const next = reset ? undefined : widthAfterKey(event, { width, bounds, rtl });
        if (!reset && next === undefined) return;
        event.preventDefault();
        keep(next);
      },
      onReset: () => keep(undefined),
    },
  };
}

/**
 * The grip of a pane the reader resizes: the gutter in front of the pane, with a short bar in
 * its middle that grows and takes the accent under the pointer, with the focus (and its ring)
 * and while it is dragged. A separator to assistive tech, with the pane's width in rem as its
 * value; the arrow keys, Home and End move it, Enter or a double press gives the pane its own
 * width back. It lies in the gutter of the pane's own box, as wide as `--detail-pane-gap`.
 */
export function PaneGrip({
  label,
  width,
  bounds,
  dragging,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onKeyDown,
  onReset,
}: PaneGripProps) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(width)}
      aria-valuemin={Math.round(bounds.min)}
      aria-valuemax={Math.round(bounds.max)}
      aria-valuetext={`${Math.round(width)} rem`}
      tabIndex={0}
      data-slot="detail-pane-grip"
      data-dragging={dragging ? "" : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onPointerCancel}
      onKeyDown={onKeyDown}
      onDoubleClick={onReset}
      className={cn(
        "group/grip absolute inset-y-0 left-0 z-1 flex w-(--detail-pane-gap) items-center justify-center",
        // The ring stands on the bar: around the whole gutter it would be a tall empty box.
        "cursor-col-resize touch-none select-none focus-visible:outline-hidden",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex h-14 max-h-full w-1 rounded-full",
          "group-focus-visible/grip:outline-2 group-focus-visible/grip:outline-offset-2 group-focus-visible/grip:outline-accent",
        )}
      >
        <span
          className={cn(
            // Grown by `scale`, not by its height: nothing is laid out again. Under reduced
            // motion it keeps its length and only takes the accent.
            "size-full scale-y-[0.57] rounded-full bg-fg-muted/30 transition-[scale,background-color] spring-seat",
            "group-hover/grip:bg-accent group-hover/grip:spring-snap motion-safe:group-hover/grip:scale-y-100",
            "group-focus-visible/grip:bg-accent motion-safe:group-focus-visible/grip:scale-y-100",
            "group-data-dragging/grip:bg-accent motion-safe:group-data-dragging/grip:scale-y-100",
            "forced-colors:bg-[CanvasText] forced-colors:group-hover/grip:bg-[Highlight] forced-colors:group-focus-visible/grip:bg-[Highlight]",
          )}
        />
      </span>
    </div>
  );
}
