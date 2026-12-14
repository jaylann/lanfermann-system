import { describe, expect, it } from "vitest";

import { actionTargets } from "./row-actions";

const shown = (...ids: string[]) => ids.map((id) => ({ id }));
const all = shown("m1", "m2", "m3", "m4", "m5");

describe("actionTargets", () => {
  it("acts on the record alone where nothing is chosen", () => {
    expect(actionTargets("m1", new Set(), all)).toEqual(["m1"]);
  });

  it("acts on the record alone where others are chosen and it is not", () => {
    expect(actionTargets("m1", new Set(["m2", "m3"]), all)).toEqual(["m1"]);
  });

  it("acts on the record alone where it is the only one chosen", () => {
    expect(actionTargets("m1", new Set(["m1"]), all)).toEqual(["m1"]);
  });

  it("acts on every chosen record where it is one of them", () => {
    expect(actionTargets("m3", new Set(["m1", "m3", "m5"]), all)).toEqual(["m1", "m3", "m5"]);
  });

  it("leaves out chosen records the search or a filter hides", () => {
    expect(actionTargets("m1", new Set(["m1", "m3", "m5"]), shown("m1", "m5"))).toEqual([
      "m1",
      "m5",
    ]);
  });
});
