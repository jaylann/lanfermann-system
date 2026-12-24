import { describe, expect, it } from "vitest";

import { wayClear } from "./clear-of-fade";

const box = { left: 100, right: 420 };
const pad = { left: 40, right: 40 };

describe("the way clear of a fade", () => {
  it("is none for a control between the two fades", () => {
    expect(wayClear({ left: 140, right: 380 }, box, pad)).toBe(0);
  });

  it("leads on to a control in the end's fade, and back to one in the start's", () => {
    expect(wayClear({ left: 372, right: 492 }, box, pad)).toBe(112);
    expect(wayClear({ left: 60, right: 180 }, box, pad)).toBe(-80);
  });

  it("is none for a control wider than the room between the fades", () => {
    expect(wayClear({ left: 60, right: 460 }, box, pad)).toBe(0);
  });
});
