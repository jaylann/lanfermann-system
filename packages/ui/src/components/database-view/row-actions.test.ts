import { describe, expect, it } from "vitest";

import { actionTargets } from "./row-actions";

describe("actionTargets", () => {
  it("acts on the record alone where nothing is chosen", () => {
    expect(actionTargets("m1", new Set())).toEqual(["m1"]);
  });

  it("acts on the record alone where others are chosen and it is not", () => {
    expect(actionTargets("m1", new Set(["m2", "m3"]))).toEqual(["m1"]);
  });

  it("acts on the record alone where it is the only one chosen", () => {
    expect(actionTargets("m1", new Set(["m1"]))).toEqual(["m1"]);
  });

  it("acts on every chosen record where it is one of them", () => {
    expect(actionTargets("m3", new Set(["m1", "m3", "m5"]))).toEqual(["m1", "m3", "m5"]);
  });
});
