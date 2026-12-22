import { describe, expect, it } from "vitest";

import { KeptWidths } from "./kept-widths";

describe("KeptWidths", () => {
  it("keeps a width, one of nothing as well", () => {
    const widths = new KeptWidths();
    expect(widths.get("Angebot.pdf")).toBeUndefined();
    widths.set("Angebot.pdf", 11);
    widths.set("", 0);
    expect(widths.get("Angebot.pdf")).toBe(11);
    expect(widths.get("")).toBe(0);
  });

  it("drops its widths when it is cleared", () => {
    const widths = new KeptWidths();
    widths.set("Angebot.pdf", 11);
    widths.clear();
    expect(widths.get("Angebot.pdf")).toBeUndefined();
  });

  it("keeps its widths while the drawing stays, and drops them when it changes", () => {
    const widths = new KeptWidths();
    widths.drawnWith("14px Inter");
    widths.set("Angebot.pdf", 11);
    widths.drawnWith("14px Inter");
    expect(widths.get("Angebot.pdf")).toBe(11);
    widths.drawnWith("16px Inter");
    expect(widths.get("Angebot.pdf")).toBeUndefined();
  });
});
