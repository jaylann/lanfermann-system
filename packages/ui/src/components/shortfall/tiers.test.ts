import { describe, expect, it } from "vitest";

import { shared, tiered, variants } from "./tiers";

const letters = (...layouts: string[]) =>
  shared(
    layouts.map((layout) => layout.split(" ")),
    // „r3“ and „r5“ are two keys of one name.
    (item) => ({ id: item, name: item[0]! }),
  );

describe("one drawing for every width", () => {
  it("has once what several layouts have, in the order of each of them", () => {
    const found = letters("a r5", "a b c r3", "a b c d r2", "a b c d e");
    expect(found.map(({ item }) => item)).toEqual(["a", "r5", "b", "c", "r3", "d", "r2", "e"]);
    for (const [tier, layout] of ["a r5", "a b c r3", "a b c d r2", "a b c d e"].entries())
      expect(found.flatMap(({ at }) => at[tier] ?? []).join(" ")).toBe(layout);
  });

  it("tells apart what differs under one name, the widest layout's first", () => {
    const keys = letters("a r5", "a b r3").map(({ item, key }) => [item, key]);
    expect(keys).toEqual([
      ["a", "0 a"],
      ["r5", "1 r"],
      ["b", "0 b"],
      ["r3", "0 r"],
    ]);
  });

  it("never gives two things one key, also where a name ends in a number", () => {
    const layouts = [
      [["Kurs", 1]],
      [
        ["Kurs", 2],
        ["Kurs 1", 1],
      ],
    ] as [string, number][][];
    const keys = shared(layouts, ([name, of]) => ({ id: `${name} ${of}`, name })).map(
      ({ key }) => key,
    );
    expect(new Set(keys).size).toBe(3);
  });

  it("keeps a layout that stands alone as it is", () => {
    expect(letters("a b r3").map(({ key, at }) => [key, at])).toEqual([
      ["0 a", ["a"]],
      ["0 b", ["b"]],
      ["0 r", ["r3"]],
    ]);
  });
});

describe("what one place holds", () => {
  it("is there once for all the widths it is the same at", () => {
    const found = variants(["r5", "r3", undefined, "r3"], (item) => item);
    expect(found.map(({ item, at }) => [item, at])).toEqual([
      ["r5", ["r5", undefined, undefined, undefined]],
      ["r3", [undefined, "r3", undefined, "r3"]],
    ]);
  });
});

describe("the numbers of an element", () => {
  it("are there once where every width has the same, and else for each width", () => {
    const [near, far] = [
      { "--from": "0px", "--to": "4px" },
      { "--from": "0px", "--to": "8px" },
    ];
    expect(tiered([near, far])).toEqual({
      "data-tiers": undefined,
      style: { "--from": "0px", "--to-0": "4px", "--to-1": "8px" },
    });
  });

  it("say at which widths it is there at all", () => {
    expect(tiered([undefined, { "--x": "80px" }, { "--x": "80px" }])).toEqual({
      "data-tiers": "1 2",
      style: { "--x": "80px" },
    });
    expect(tiered([{}, undefined])).toEqual({ "data-tiers": "0", style: {} });
  });
});
