import { describe, expect, it } from "vitest";

import { tracksOf } from "./column-move";

describe("tracksOf", () => {
  it("counts the tracks of a computed template and reads the first one's width", () => {
    expect(tracksOf("176px 176px 176px 176px")).toEqual({ count: 4, width: 176 });
  });

  it("reads widths in fractions of a pixel and extra spaces", () => {
    expect(tracksOf("  176.656px   176.672px ")).toEqual({ count: 2, width: 176.656 });
  });

  it("is one track of no width where the grid has no tracks yet", () => {
    expect(tracksOf("none")).toEqual({ count: 1, width: 0 });
    expect(tracksOf("")).toEqual({ count: 1, width: 0 });
  });
});
