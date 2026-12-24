import { fireEvent, fn } from "storybook/test";

import { PLACES } from "./world";

/** What the stories of the `WorldMap` that are tests find in it, and the hands they have on it. */

/** A part of the map by its slot. */
export function part(root: ParentNode, slot: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(`[data-slot="world-map-${slot}"]`);
  if (!found) throw new Error(`The map has no ${slot}.`);
  return found;
}
export const lineOf = (root: ParentNode) => part(root, "readout");
export const saidOf = (root: ParentNode) => root.querySelector('[aria-live="polite"]');
export const framed = (root: ParentNode) => part(root, "map").hasAttribute("data-framed");

/** Every transition of the map has ended, so a country stands where it will stay. */
export const settled = (root: ParentNode) =>
  Promise.all(
    part(root, "map")
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished.catch(() => undefined)),
  );

/** A point on the screen where a country's own shape or mark is on top. */
export function pointOn(root: ParentNode, code: string) {
  for (const shape of root.querySelectorAll(`[data-code="${code}"]`)) {
    const box = shape.getBoundingClientRect();
    for (let step = 0; step < 81; step++) {
      const clientX = box.left + (box.width * ((step % 9) + 1)) / 10;
      const clientY = box.top + (box.height * (Math.floor(step / 9) + 1)) / 10;
      const under = document.elementFromPoint(clientX, clientY)?.closest("[data-code]");
      if (under?.getAttribute("data-code") === code) return { clientX, clientY };
    }
  }
  throw new Error(`${code} is nowhere on top.`);
}

/** Where the middle of a country lies on the screen, whatever is drawn over it. */
export function middleOf(root: ParentNode, code: string) {
  const at = PLACES.get(code)?.at;
  const drawing = root.querySelector<SVGGElement>('[data-slot="world-map-countries"]');
  const screen = drawing?.getScreenCTM();
  if (!at || !screen) throw new Error(`The map has no place for ${code}.`);
  const { x, y } = new DOMPoint(...at).matrixTransform(screen);
  return { clientX: x, clientY: y };
}

/** The mouse to a point, as a browser reports it: to what lies there. */
export function pointAt(at: { clientX: number; clientY: number }) {
  const target = document.elementFromPoint(at.clientX, at.clientY) ?? document.body;
  return fireEvent.pointerMove(target, { ...at, pointerType: "mouse" });
}
/** A tap: the finger down and up, then the click a browser sends after it. */
export async function tap(target: Element, at: { clientX: number; clientY: number }) {
  const finger = { ...at, pointerId: 2, pointerType: "touch", isPrimary: true };
  await fireEvent.pointerDown(target, finger);
  await fireEvent.pointerUp(target, finger);
  return fireEvent.click(target, at);
}
export const tapOn = (at: { clientX: number; clientY: number }) =>
  tap(document.elementFromPoint(at.clientX, at.clientY) ?? document.body, at);

export const followed = fn<(href: string | null) => void>();
/** Notes where a link would lead in place of going there, which would close the test's page. */
export function noteLinks() {
  followed.mockClear();
  const note = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link || event.defaultPrevented) return;
    event.preventDefault();
    followed(link.getAttribute("href"));
  };
  document.addEventListener("click", note);
  return () => document.removeEventListener("click", note);
}

/** A country's own shape. */
export function shapeOf(root: ParentNode, code: string): SVGPathElement {
  const found = root.querySelector<SVGPathElement>(`path[data-code="${code}"]`);
  if (!found) throw new Error(`The map has no ${code}.`);
  return found;
}
/** The mouse leaves the map, as a browser reports it: React makes its „leave“ from this. */
export const pointAway = (root: ParentNode) =>
  fireEvent.pointerOut(part(root, "map"), {
    pointerType: "mouse",
    relatedTarget: document.body,
  });
/** Until the next frame is drawn. */
export const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * Every rule for a touch screen (`pointer-coarse:`) holds in this page, which has a mouse. Returns
 * the undo.
 */
export function asOnTouch(): () => void {
  const changed: CSSMediaRule[] = [];
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && rule.media.mediaText === "(pointer: coarse)") {
        rule.media.mediaText = "all";
        changed.push(rule);
      }
      if ("cssRules" in rule) visit((rule as CSSGroupingRule).cssRules);
    }
  };
  for (const { cssRules } of document.styleSheets) visit(cssRules);
  return () => {
    for (const rule of changed) rule.media.mediaText = "(pointer: coarse)";
  };
}
