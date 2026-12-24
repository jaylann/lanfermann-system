import { describe, expect, it } from "vitest";

import { wayClear } from "./clear-of-fade";

const box = { from: 100, to: 420 };
const pad = { from: 40, to: 40 };

describe("the way clear of a fade", () => {
  it("is none for a control between the two fades", () => {
    expect(wayClear({ from: 140, to: 380 }, box, pad)).toBe(0);
  });

  it("leads on to a control in the end's fade, and back to one in the start's", () => {
    expect(wayClear({ from: 372, to: 492 }, box, pad)).toBe(112);
    expect(wayClear({ from: 60, to: 180 }, box, pad)).toBe(-80);
  });

  it("is none for a control wider than the room between the fades, or leads to its start", () => {
    expect(wayClear({ from: 60, to: 460 }, box, pad)).toBe(0);
    expect(wayClear({ from: 60, to: 460 }, box, pad, "starts")).toBe(-80);
  });
});
