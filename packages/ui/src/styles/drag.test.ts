import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const drag = readFileSync(join(import.meta.dirname, "drag.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

/** What stands between the brace after `start` and the one that closes it, on one line. */
function body(css: string, start: string) {
  const from = css.indexOf(start);
  if (from === -1) throw new Error(`drag.css has no ${start}`);
  const open = css.indexOf("{", from);
  let depth = 0;
  for (let at = open; at < css.length; at += 1) {
    if (css[at] === "{") depth += 1;
    if (css[at] === "}") depth -= 1;
    if (depth === 0)
      return css
        .slice(open + 1, at)
        .replace(/\s+/g, " ")
        .trim();
  }
  throw new Error(`${start} is not closed in drag.css`);
}

describe("drag layers", () => {
  const layer = body(drag, "@utility drag-layer");
  const drop = body(drag, "@utility drop-layer");

  it("places the layer by translate from plain numbers, over the page, without taking the pointer", () => {
    expect(layer).toContain("position: fixed;");
    expect(layer).toContain("top: 0; left: 0;");
    expect(layer).toContain(
      "translate: calc(var(--drag-x, 0) * 1px) calc(var(--drag-y, 0) * 1px);",
    );
    expect(layer).toContain("width: calc(var(--drag-w) * 1px);");
    expect(layer).toContain("height: calc(var(--drag-h) * 1px);");
    expect(layer).toContain("pointer-events: none;");
    // Above the popups (`z-50`), the outline under the copy.
    const z = (block: string) => Number(/z-index: (\d+);/.exec(block)?.[1]);
    expect(z(layer)).toBeGreaterThan(50);
    expect(z(drop)).toBeGreaterThan(50);
    expect(z(drop)).toBeLessThan(z(layer));
  });

  it("does not hand a layer's place or size down to a layer inside it", () => {
    for (const name of ["x", "y", "w", "h"])
      expect(body(drag, `@property --drag-${name}`)).toBe('syntax: "*"; inherits: false;');
  });

  it("never eases the place: the hand is the curve", () => {
    expect(drag).not.toMatch(/transition|animation/);
    // The custom properties feed `translate` only, never an inset.
    expect(drag).not.toMatch(/(?:top|left|right|bottom|inset[\w-]*)\s*:\s*[^;]*--drag-/);
  });

  it("keeps an anchor at its point: a box of no size, moved by translate from plain numbers", () => {
    const anchor = body(drag, "@utility anchor-layer");
    expect(anchor).toContain("position: absolute;");
    expect(anchor).toContain("top: 0; left: 0;");
    expect(anchor).toContain("width: 0; height: 0;");
    expect(anchor).toContain("translate: calc(var(--anchor-x) * 1px) calc(var(--anchor-y) * 1px);");
    // Its coordinates feed `translate` only, never an inset.
    expect(drag).not.toMatch(/(?:top|left|right|bottom|inset[\w-]*)\s*:\s*[^;]*--anchor-/);
  });

  it("registers the anchor's point as numbers of its own, nought until written", () => {
    for (const name of ["x", "y"])
      expect(body(drag, `@property --anchor-${name}`)).toBe(
        'syntax: "<number>"; inherits: false; initial-value: 0;',
      );
  });

  it("lets an anchor take the pointer, under the drag layers and the popups", () => {
    const anchor = body(drag, "@utility anchor-layer");
    const z = (block: string) => Number(/z-index: (\d+);/.exec(block)?.[1]);
    expect(anchor).toContain("pointer-events: auto;");
    expect(z(anchor)).toBeLessThan(50);
    expect(z(anchor)).toBeLessThan(z(body(drag, "@utility drop-layer")));
    expect(z(anchor)).toBeLessThan(z(layer));
  });

  it("keeps an anchor in forced colours and asks for no layer of its own", () => {
    const anchor = body(drag, "@utility anchor-layer");
    expect(anchor).not.toMatch(/display|opacity|visibility|will-change|forced-colors/);
  });

  it("keeps an edge in a system colour in forced colours", () => {
    expect(body(layer, "@media (forced-colors: active)")).toBe(
      "outline: 1px solid CanvasText; outline-offset: -1px;",
    );
    expect(drop).toMatch(/^@apply drag-layer;/);
    expect(body(drop, "@media (forced-colors: active)")).toBe(
      "outline: 2px solid Highlight; outline-offset: -2px;",
    );
  });
});
