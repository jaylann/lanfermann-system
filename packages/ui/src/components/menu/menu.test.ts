import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { listItem } from "@/internal/popup";

/**
 * The rows of a menu stand in a portal, which a server does not render, so this reads the
 * classes where they are written.
 */
const source = readFileSync(new URL("./menu.tsx", import.meta.url), "utf8");

/** What every state of a highlighted danger row is written under. */
const highlightedDanger = "data-[tone=danger]:not-data-disabled:data-highlighted:";

describe("a highlighted danger row in forced colours", () => {
  it("lays its wash under a selector that outweighs the row's own highlight", () => {
    expect(source).toContain(`${highlightedDanger}bg-danger-soft`);
    expect(source).toContain("data-[tone=danger]:not-data-disabled:text-danger");
    // Two conditions against the wash's three: this one alone left the row in the canvas colour.
    expect(listItem.split(" ")).toContain("forced-colors:data-highlighted:bg-[color:Highlight]");
  });

  it("takes the system's selection colours under the wash's own selector", () => {
    for (const answer of ["bg-[color:Highlight]", "text-[color:HighlightText]", "bg-none"]) {
      expect(source).toContain(`forced-colors:${highlightedDanger}${answer}`);
    }
  });

  it("names no forced colour under a lighter selector, which would not apply", () => {
    expect(source).not.toMatch(/forced-colors:data-\[tone=danger\]:data-highlighted:/);
  });
});
