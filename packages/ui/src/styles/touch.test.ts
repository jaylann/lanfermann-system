import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(join(import.meta.dirname, file), "utf8");

/** The declarations of every rule whose selector matches, as `name: value` lines. */
function blocks(css: string, selector: RegExp) {
  const found: string[][] = [];
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selector.test(match[1]!.trim())) continue;
    found.push(
      match[2]!
        .split(";")
        .map((line) => line.replace(/\/\*.*?\*\//g, "").trim())
        .filter(Boolean)
        .map((line) => line.replace(/\s*:\s*/, ": ")),
    );
  }
  return found;
}

/** What stands between the brace after `start` and the one that closes it, on one line. */
function body(css: string, start: string) {
  const from = css.indexOf(start);
  if (from === -1) throw new Error(`touch.css has no ${start}`);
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
  throw new Error(`${start} is not closed in touch.css`);
}

describe("touch", () => {
  const touch = read("touch.css");

  it("draws the same 44px target for a real touch pointer and a forced one", () => {
    const targets = blocks(touch, /::after$/);
    expect(targets).toHaveLength(2);
    expect(targets[0]).toEqual(targets[1]);
    expect(targets[0]).toContain("width: max(100%, var(--touch-target-size, 2.75rem))");
    expect(targets[0]).toContain("height: max(100%, var(--touch-target-size, 2.75rem))");
  });

  it("lays a row's targets under its keys for a real touch pointer and a forced one alike", () => {
    const row = touch.slice(touch.indexOf("@utility touch-row"));
    const real = body(row, "@media (pointer: coarse)");
    const forced = body(row, '&:where([data-pointer="coarse"] *)');
    expect(real).toEqual(forced);
    expect(real).toContain("isolation: isolate;");
    expect(real).toContain("--touch-target-z: -1;");
  });

  it("makes a whole entry the target for a real touch pointer and a forced one alike", () => {
    const entry = touch.slice(touch.indexOf("@utility touch-entry"));
    const real = body(entry, "@media (pointer: coarse)").replace(/^&::before \{ | \}$/g, "");
    expect(real).toEqual(body(entry, '&:where([data-pointer="coarse"] *)::before'));
    // Only where the entry says that it is one: elsewhere a target without a size would cover a page.
    expect(real).toContain("content: var(--touch-entry, none);");
  });

  it("leaves the control sizes alone: a touch pointer does not change the density", () => {
    expect(touch).not.toMatch(/--control-(sm|md|lg)\s*:/);
    expect(read("density.css")).not.toMatch(/pointer:\s*coarse/);
  });
});
