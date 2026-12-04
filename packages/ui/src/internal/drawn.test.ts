import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { drawn } from "./drawn";

describe("drawn", () => {
  it.each([null, undefined, false, true, ""])("is false for %j: React draws nothing", (node) => {
    expect(drawn(node)).toBe(false);
  });

  it.each([0, "0", " ", "Bezahlt", 12.5])("is true for %j", (node) => {
    expect(drawn(node)).toBe(true);
  });

  it("is true for an element, even one that may draw nothing itself", () => {
    expect(drawn(createElement("span"))).toBe(true);
  });

  it("is false for a list of nothing, at any depth", () => {
    expect(drawn([])).toBe(false);
    expect(drawn([null, false, "", [undefined, []]])).toBe(false);
  });

  it("is true for a list with one thing in it", () => {
    expect(drawn([null, "Entwurf"])).toBe(true);
    expect(drawn([[], [createElement("span")]])).toBe(true);
  });
});
