import { describe, expect, it } from "vitest";

import { stopAfter } from "./reading";

const rows = [
  [
    { key: "a1", at: 0.2 },
    { key: "a2", at: 0.5 },
    { key: "a3", at: 0.9 },
  ],
  // A kind of which nothing is known has nothing to read.
  [],
  [
    { key: "b1", at: 0.45 },
    { key: "b2", at: 0.8 },
  ],
];
const after = (from: string | null, key: string, ctrl = false) => stopAfter(rows, from, key, ctrl);

describe("the keys of a track record", () => {
  it("begin at the first try, and with End at the last", () => {
    for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home"])
      expect(after(null, key)).toBe("a1");
    expect(after(null, "End")).toBe("b2");
  });

  it("walk a row from the lowest value to the highest and stop at its ends", () => {
    expect(after("a1", "ArrowRight")).toBe("a2");
    expect(after("a3", "ArrowRight")).toBe("a3");
    expect(after("a1", "ArrowLeft")).toBe("a1");
    expect(after("a3", "Home")).toBe("a1");
    expect(after("a1", "End")).toBe("a3");
  });

  it("lead to the nearest try of the next row that has one", () => {
    expect(after("a2", "ArrowDown")).toBe("b1");
    expect(after("a3", "ArrowDown")).toBe("b2");
    expect(after("b2", "ArrowUp")).toBe("a3");
    expect(after("a2", "ArrowUp")).toBe("a2");
    expect(after("b1", "ArrowDown")).toBe("b1");
  });

  it("lead to the very first and the very last with Ctrl", () => {
    expect(after("b1", "Home", true)).toBe("a1");
    expect(after("a1", "End", true)).toBe("b2");
  });

  it("leave every other key to the page, and lead nowhere without a try", () => {
    expect(after("a1", "PageDown")).toBeNull();
    expect(after(null, "a")).toBeNull();
    expect(stopAfter([[]], null, "ArrowRight")).toBeNull();
  });
});
