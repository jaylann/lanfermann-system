"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";

/** A surface's place inside the cell, at rest: its own translate is not counted. */
export type MorphBox = { x: number; y: number; w: number; h: number; r: number };

/** The insets that cut `outer` down to `inner`, with `inner`'s corner: a clip-path. */
export function insetTo(outer: MorphBox, inner: MorphBox): string {
  const top = inner.y - outer.y;
  const left = inner.x - outer.x;
  const right = outer.x + outer.w - (inner.x + inner.w);
  const bottom = outer.y + outer.h - (inner.y + inner.h);
  return `inset(${top}px ${right}px ${bottom}px ${left}px round ${inner.r}px)`;
}

function boxOf(surface: HTMLElement, cell: HTMLElement): MorphBox | null {
  const w = surface.offsetWidth;
  const h = surface.offsetHeight;
  if (w === 0 || h === 0) return null;
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = surface;
  while (node && node !== cell) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  if (node !== cell) return null;
  // A round shape asks for an endless corner; drawn, it is half the short side.
  const corner = Number.parseFloat(getComputedStyle(surface).borderTopLeftRadius) || 0;
  return { x, y, w, h, r: Math.min(corner, h / 2, w / 2) };
}

/** Every property of the shape eases on `glide`: a part travelling without a bounce. */
const EASE = "var(--transition-duration-spring-glide) var(--ease-spring-glide)";
const SHAPE = ["translate", "width", "height", "border-radius"]
  .map((p) => `${p} ${EASE}`)
  .join(", ");
/** The floats only move and fade: the compositor does it, and their blur is drawn once. */
const FLOAT = ["translate", "scale", "opacity"].map((p) => `${p} ${EASE}`).join(", ");

function draw(shell: HTMLElement, box: MorphBox, animate: boolean) {
  shell.style.transition = animate ? SHAPE : "none";
  shell.style.translate = `${box.x}px ${box.y}px`;
  shell.style.width = `${box.w}px`;
  shell.style.height = `${box.h}px`;
  shell.style.borderRadius = `${box.r}px`;
}

/**
 * A float drawn at the size of `base` and scaled so that it covers `at`: its blur is that of
 * `base` exactly where it stands at `base`, and only scaled on the way.
 */
function drawFloat(
  float: HTMLElement,
  base: MorphBox,
  at: MorphBox,
  opacity: number,
  animate: boolean,
) {
  float.style.transition = animate ? FLOAT : "none";
  float.style.width = `${base.w}px`;
  float.style.height = `${base.h}px`;
  float.style.borderRadius = `${base.r}px`;
  float.style.translate = `${at.x}px ${at.y}px`;
  float.style.scale = `${at.w / base.w} ${at.h / base.h}`;
  float.style.opacity = String(opacity);
}

/** Where the shell stands this frame, mid-way through a morph. */
function shellNow(shell: HTMLElement): MorphBox {
  const style = getComputedStyle(shell);
  const [x = 0, y = 0] = style.translate.split(" ").map((part) => Number.parseFloat(part) || 0);
  return {
    x,
    y,
    w: Number.parseFloat(style.width) || 0,
    h: Number.parseFloat(style.height) || 0,
    r: Number.parseFloat(style.borderTopLeftRadius) || 0,
  };
}

/**
 * The dock and its closed form (the pill, or the round key on a touch screen) are one shape
 * that changes: on opening and closing, a shell with the dock's cut (`shellRef`) takes the
 * place of whichever surface was there and eases to the other's outline, and the dock's content
 * is cut to that shape while it comes or goes, so nothing stands outside it. Mid-way it turns
 * around from where it is. The surfaces carry `data-morph-surface` (`dock`, `pill`, `key`); the
 * cell says `data-morph` while the shell stands in for them (dock.css).
 *
 * The shell is drawn anew on every frame, so it carries only the near part of the cut
 * (`depth-dock-shape`). The long float, whose blur is costly to draw, stands on two layers
 * under it (`data-float="from"` and `"to"`), each drawn once at one end's size and only moved
 * and scaled: the first fades as the second comes, so the float is exact at both ends.
 *
 * `closed` is the face the dock becomes, or comes from: what shows while it is closed, or `null`
 * where none shows (no key on a desktop, nothing searched): then it simply fades, as it does under
 * reduced motion. It is known without measuring, so the fade is not held back.
 */
export function useDockMorph(
  cellRef: RefObject<HTMLElement | null>,
  shellRef: RefObject<HTMLElement | null>,
  open: boolean,
  closed: "pill" | "key" | null,
): void {
  const was = useRef(open);

  // The shell gives the surfaces back once it has arrived.
  useLayoutEffect(() => {
    const cell = cellRef.current;
    const shell = shellRef.current;
    if (!cell || !shell) return;
    const arrived = (event: TransitionEvent) => {
      if (
        event.target !== shell ||
        (event.propertyName !== "width" && event.propertyName !== "height")
      ) {
        return;
      }
      if (shell.getAnimations().some((animation) => animation.playState === "running")) return;
      settle(cell);
    };
    shell.addEventListener("transitionend", arrived);
    return () => shell.removeEventListener("transitionend", arrived);
  }, [cellRef, shellRef]);

  useLayoutEffect(() => {
    if (was.current === open) return;
    was.current = open;
    const cell = cellRef.current;
    const shell = shellRef.current;
    if (!cell || !shell || closed === null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const find = (name: string) =>
      cell.querySelector<HTMLElement>(`[data-morph-surface="${name}"]`);
    const dock = find("dock");
    const other = find(closed);
    if (!dock || !other) return;
    // Already on its way: the shell and the cut take their new goal from where they stand.
    const turning = cell.hasAttribute("data-morph");
    // Said before anything is measured: a measure lays the page out, and the face that just
    // opened would start its fade there, before the morph could hold it back (dock.css).
    cell.setAttribute("data-morph", open ? "open" : "close");
    const dockBox = boxOf(dock, cell);
    const otherBox = boxOf(other, cell);
    if (!dockBox || !otherBox) return settle(cell);
    // Turning mid-way, it sets off from where the shell stands now.
    const from = turning ? shellNow(shell) : open ? otherBox : dockBox;
    const to = open ? dockBox : otherBox;
    const floatFrom = cell.querySelector<HTMLElement>('[data-float="from"]');
    const floatTo = cell.querySelector<HTMLElement>('[data-float="to"]');

    draw(shell, from, false);
    if (floatFrom) drawFloat(floatFrom, from, from, 1, false);
    if (floatTo) drawFloat(floatTo, to, from, 0, false);
    dock.style.setProperty("--grow-also", "clip-path 0s");
    dock.style.clipPath = insetTo(dockBox, from);
    // Laid out at the start, so the transitions run from there.
    void shell.offsetWidth;
    draw(shell, to, true);
    if (floatFrom) drawFloat(floatFrom, from, to, 0, true);
    if (floatTo) drawFloat(floatTo, to, to, 1, true);
    dock.style.setProperty("--grow-also", `clip-path ${EASE}`);
    dock.style.clipPath = insetTo(dockBox, to);
    // No change of shape at all (a pill as wide as the dock): nothing would say it has arrived.
    if (from.w === to.w && from.h === to.h && !turning) settle(cell);
  }, [open, closed, cellRef, shellRef]);
}

/** The surfaces wear their own cut again, and the shell is gone. */
function settle(cell: HTMLElement) {
  cell.removeAttribute("data-morph");
  const dock = cell.querySelector<HTMLElement>('[data-morph-surface="dock"]');
  if (dock) {
    dock.style.removeProperty("--grow-also");
    dock.style.removeProperty("clip-path");
  }
}
