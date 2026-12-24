import { readFileSync } from "node:fs";

import { Copy01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { describe, expect, it } from "vitest";

import { listItem, listSheetFits } from "@/internal/popup";
import { cn } from "@/lib/cn";

import { rowLook } from "./menu";

/**
 * The rows of a menu stand in a portal, which a server does not render, so this reads the
 * classes where they are written.
 */
const source = readFileSync(new URL("./menu.tsx", import.meta.url), "utf8");
const contextSource = readFileSync(
  new URL("../context-menu/context-menu.tsx", import.meta.url),
  "utf8",
);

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

describe("a row with keys", () => {
  it("wears the highlight itself, whichever of its items is reached", () => {
    expect(source).toContain('"has-data-highlighted:bg-hover"');
    // No hover of its own: a row under a resting pointer would stay lit beside the keyboard's.
    expect(source).not.toMatch(/group\/row[^"]*\bhover:bg-hover/);
  });

  it("takes an item's own ground away, so the row is washed once", () => {
    const label = "min-w-0 flex-1 data-highlighted:bg-transparent";
    expect(source).toContain(`const rowLabel = "${label}"`);
    const classes = cn(listItem, label).split(" ");
    expect(classes).toContain("data-highlighted:bg-transparent");
    expect(classes).not.toContain("data-highlighted:bg-hover");
  });

  it("takes the system's selection colours in forced colours, as a row of its own does", () => {
    for (const answer of [
      "bg-[color:Highlight]",
      "text-[color:HighlightText]",
      "[forced-color-adjust:none]",
      "**:text-inherit!",
    ]) {
      expect(source).toContain(`forced-colors:has-data-highlighted:${answer}`);
      expect(listItem).toContain(`forced-colors:data-highlighted:${answer}`);
    }
  });

  it("rings a reached key, in the text's colour where the row is the system's highlight", () => {
    expect(source).toContain("group-focus-visible/key:outline-2");
    expect(source).toContain("group-focus-visible/key:outline-accent");
    expect(source).toContain(
      "forced-colors:group-data-highlighted/key:[outline:2px_solid_HighlightText]!",
    );
    // An authored wash would lie on the system's highlight under text it was not made for.
    expect(source).toContain('"forced-colors:bg-transparent!"');
  });

  it("shows its keys with the highlight, and always to a finger", () => {
    for (const shown of [
      "group-has-data-highlighted/row:opacity-100",
      "pointer-coarse:opacity-100",
    ])
      expect(source).toContain(shown);
    expect(source).toMatch(/group\/key touch-target /);
    expect(source).toContain('"touch-row pointer-coarse:overflow-clip"');
  });
});

describe("the place one is in, in forced colours", () => {
  // The recipe of a row alone, and the one of a `MenuRow`, which the item names from inside.
  const forms = {
    rest: ["data-current:", "[[data-slot=menu-row]:has(>&)]:"],
    reached: [
      "data-current:data-highlighted:",
      "[[data-slot=menu-row]:has(>&):has([data-highlighted])]:",
    ],
  };

  it("is outlined, since the tint is gone there", () => {
    for (const form of forms.rest)
      expect(source).toContain(`forced-colors:${form}[outline:1px_solid_CanvasText]`);
  });

  it("keeps an outline inside the system's highlight while it is reached", () => {
    for (const form of forms.reached) {
      expect(source).toContain(`forced-colors:${form}[outline:1px_solid_HighlightText]`);
      expect(source).toContain(`forced-colors:${form}-outline-offset-3`);
    }
  });
});

describe("rowLook", () => {
  it("gives a remove row the trash symbol and the danger tone", () => {
    expect(rowLook({ remove: true })).toEqual({ icon: Delete02Icon, tone: "danger" });
  });

  it("lets a remove row outweigh a symbol and a tone of its own", () => {
    const look = rowLook({ remove: true, icon: Copy01Icon, tone: "neutral" });
    expect(look).toEqual({ icon: Delete02Icon, tone: "danger" });
  });

  it("keeps any other row's own symbol and tone", () => {
    expect(rowLook({ icon: Copy01Icon })).toEqual({ icon: Copy01Icon, tone: undefined });
    expect(rowLook({ remove: false, icon: Copy01Icon, tone: "danger" })).toEqual({
      icon: Copy01Icon,
      tone: "danger",
    });
    expect(rowLook({})).toEqual({ icon: undefined, tone: undefined });
  });
});

describe("the keys of a danger row", () => {
  it("take the danger colour, outweighing the highlight's darker caps", () => {
    // Three conditions against the highlight's two, so the caps stay red when the row is reached.
    expect(source).toContain(
      "group-data-[tone=danger]:not-group-data-disabled:[&_kbd]:text-danger",
    );
    expect(source).toContain("group-data-highlighted:[&_kbd]:text-fg");
  });

  it("stay grey on a disabled danger row, as its words do", () => {
    expect(source).toContain("group-data-disabled:[&_kbd]:text-on-disabled");
    expect(source).not.toMatch(/group-data-\[tone=danger\]:\[&_kbd\]:text-danger/);
  });
});

describe("a long menu", () => {
  it("is never taller than the room on its side, and scrolls inside instead", () => {
    expect(listSheetFits.split(" ")).toEqual(
      expect.arrayContaining(["max-h-(--available-height)", "overflow-y-auto"]),
    );
    // The menu's sheet and a submenu's.
    expect(source.match(/\[listSheet, listSheetFits, popupMotion/g)).toHaveLength(2);
    expect(contextSource).toContain("listSheetFits,");
  });
});
