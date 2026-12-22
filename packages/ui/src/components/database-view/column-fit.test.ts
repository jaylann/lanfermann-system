import { describe, expect, it } from "vitest";

import { type FitColumn, listFit, tableFit, tableTrack } from "./column-fit";
import { columnSteps } from "./column-steps";
import type { DatabaseProperty } from "./types";

const REM = 16;
type Type = "number" | "text" | "status" | "multiSelect";
const property = (type: Type, minWidth?: number): DatabaseProperty => ({
  id: type,
  label: "Wert",
  ...(type === "status" || type === "multiSelect" ? { type, options: [] } : { type }),
  ...(minWidth === undefined ? {} : { minWidth }),
});
const columns = (count: number, room: number, type: Type = "number"): FitColumn[] =>
  Array.from({ length: count }, () => ({ property: property(type), room }));

const list = (fits: readonly FitColumn[], keys = 0) => listFit(fits, keys);
const hide = (fits: readonly FitColumn[], quickKeys = 0, title?: number) =>
  tableFit(fits, { quickKeys, scrolls: false, title, widthOf: () => "--w" });
const sideways = (fits: readonly FitColumn[]) =>
  tableFit(fits, { quickKeys: 0, scrolls: true, widthOf: () => "--w" });
const leaves = (fit: ReturnType<typeof list>) => fit.columns.map(({ step }) => step?.leaves ?? 0);

describe("listFit", () => {
  it("keeps the first widths where the values are narrow", () => {
    expect(leaves(list(columns(4, 30)))).toEqual([18, 28, 42, 42]);
  });

  it("takes a column away just before the name would get less than 12rem", () => {
    const room = 140;
    leaves(list(columns(12, room))).forEach((step, index) => {
      if (step <= 42) return;
      // The values with the 16px before each, and the row's end.
      const name = step * REM - (index + 1) * (room + 16) - 44;
      expect(name, `column ${index}`).toBeGreaterThanOrEqual(12 * REM);
      expect(name - REM, `column ${index}`).toBeLessThan(12 * REM + (step > 128 ? 3 * REM : 0));
    });
  });

  it("never lets a column leave before the ones after it", () => {
    const mixed = [20, 300, 10, 90, 220, 15].map((room): FitColumn => ({
      property: property(room > 100 ? "number" : "text"),
      room,
    }));
    for (const keys of [0, 2, 4]) {
      for (const at of [leaves(list(mixed, keys)), leaves(hide(mixed, keys))]) {
        expect(at).toEqual(at.toSorted((a, b) => a - b));
        for (const step of at) expect(columnSteps).toContain(step);
      }
    }
  });

  it("counts a text at 10rem and an option at 14rem at most, and a figure whole", () => {
    const at = (type: Type) => leaves(list(columns(4, 400, type))).at(-1);
    expect(at("text")).toBe(Math.ceil((4 * 160 + 44) / REM + 12));
    expect(at("status")).toBe(Math.ceil((4 * 224 + 44) / REM + 12));
    expect(at("number")).toBe(Math.ceil((4 * 416 + 44) / REM + 12));
  });

  it("says below which width a column is the last one shown", () => {
    const { columns: fits } = list(columns(3, 140));
    expect(fits.map(({ step }) => step?.last)).toEqual([
      fits[1]?.step?.leaves,
      fits[2]?.step?.leaves,
      undefined,
    ]);
  });

  it("leaves the quick keys their room over a narrow last value", () => {
    const at = (keys: number) => leaves(list(columns(5, 90), keys)).at(-1) ?? 0;
    expect(at(3)).toBeGreaterThan(at(0));
    // A wide value holds them already.
    const wide = (keys: number) => leaves(list(columns(5, 180), keys)).slice(1);
    expect(wide(3)).toEqual(wide(0));
  });

  it("lets the first value go where four quick keys do not fit beside the name", () => {
    expect(leaves(list(columns(1, 30), 2))).toEqual([18]);
    expect(leaves(list(columns(1, 30), 4))[0]).toBeGreaterThan(18);
  });

  it("does not read a property's own least", () => {
    const asks = columns(4, 60).map((column) => ({ ...column, property: property("text", 400) }));
    expect(list(asks)).toEqual(list(columns(4, 60, "text")));
  });

  it("keeps a column away for good that needs more than the widest step", () => {
    expect(leaves(list(columns(60, 200))).at(-1)).toBe(Infinity);
    expect(list([], 3).columns).toEqual([]);
  });

  it("lets the name give way to a first value that is never cut, and no other", () => {
    expect(list(columns(2, 100)).title).toBe(`minmax(min(12rem,40%,100% - 10rem),1fr)`);
    expect(list(columns(2, 100, "status")).title).toBe("minmax(min(12rem,40%),1fr)");
    const [figure] = list(columns(2, 100)).columns;
    const [chip, next] = list(columns(2, 100, "status")).columns;
    expect(figure?.vars["--row-cell-min"]).toBe(`${116 / REM}rem`);
    expect(chip?.vars["--row-cell-min"]).toContain("cqi");
    expect(next?.vars["--row-cell-min"]).toBe(`${116 / REM}rem`);
  });
});

describe("tableFit where columns leave", () => {
  const at = (sum: number) => Math.ceil((sum + 240 + 36) / REM);

  it("keeps the widths of the first five where their chips have 6rem", () => {
    expect(leaves(hide(columns(5, 900, "status")))).toEqual([18, 28, 42, 56, 56]);
  });

  it("takes one of the first five away sooner beside figures, which are never cut", () => {
    const fits = [...columns(1, 200, "status"), ...columns(4, 150)];
    const steps = leaves(hide(fits));
    expect(steps[4]).toBe(at(96 + 4 * 167));
    expect(steps[4]).toBeGreaterThan(56);
  });

  it("takes the sixth away before options and texts get less than 8rem", () => {
    expect(leaves(hide(columns(9, 900, "status"))).slice(5)).toEqual([
      72,
      at(7 * 128),
      at(8 * 128),
      at(9 * 128),
    ]);
  });

  it("shares what is left where the first five need more than 72rem for their 8", () => {
    const fits = [...columns(1, 200, "status"), ...columns(4, 172)];
    const { columns: drawn } = hide(fits);
    const wide = drawn[0]?.vars["--row-cell-wide"];
    expect(wide).toContain("cqi");
    // At their own step the chip has its 6rem or more of what is left beside the rest.
    const step = drawn[4]?.step?.leaves ?? 0;
    expect(step * REM - (4 * 189 + 240 + 36)).toBeGreaterThanOrEqual(96);
    expect(hide(columns(5, 100, "status")).columns[0]?.vars["--row-cell-wide"]).not.toContain(
      "cqi",
    );
  });

  it("counts what a property asks for", () => {
    const asks = columns(4, 60, "text").map((column, index) =>
      index === 2 ? { ...column, property: property("text", 480) } : column,
    );
    const [first, second, third, fourth] = leaves(hide(asks));
    expect([first, second]).toEqual([18, 28]);
    expect(third).toBeGreaterThan(42);
    expect(fourth).toBeGreaterThan(56);
  });

  it("changes nothing for a wish below the type's least, or one a set width overrides", () => {
    const wish = (minWidth?: number, set?: number) =>
      leaves(
        hide([
          { property: property("status", minWidth), room: 200, set },
          ...columns(2, 200, "status"),
        ]),
      );
    expect(wish(40)).toEqual(wish());
    expect(wish(300, 100)).toEqual(wish(undefined, 100));
    expect(wish(300)).not.toEqual(wish());
  });

  it("takes a set width for the most, and a type's least where a column narrows", () => {
    const set = (px: number) =>
      leaves(hide(columns(8, 900, "status").map((column) => ({ ...column, set: px }))));
    expect(set(96).at(-1)).toBeLessThan(set(400).at(-1) ?? 0);
    // Set wider than its least, it still narrows to it.
    expect(set(400)).toEqual(leaves(hide(columns(8, 900, "status"))));
  });

  it("gives the columns what a title set narrower leaves, and no less for a wider one", () => {
    const steps = (title?: number) => leaves(hide(columns(9, 900, "status"), 0, title)).at(-1);
    expect(steps(160)).toBeLessThan(steps() ?? 0);
    expect(steps(700)).toBe(steps());
  });

  it("writes both leasts of what may be cut, and none for a figure", () => {
    const [text] = hide(columns(1, 900, "text")).columns;
    expect(text?.vars).toEqual({
      "--row-cell-narrow": "min(6rem,var(--w,6rem))",
      "--row-cell-wide": "min(8rem,var(--w,8rem))",
    });
    expect(hide(columns(1, 900)).columns[0]?.vars).toEqual({});
  });

  it("keeps several options what an edge can be pulled to, for a word and the count", () => {
    const narrow = (least?: number) =>
      hide(columns(1, 900, "multiSelect").map((column) => ({ ...column, least }))).columns[0]?.vars;
    expect(narrow()).toEqual({
      "--row-cell-narrow": "min(7.5rem,var(--w,7.5rem))",
      "--row-cell-wide": "min(8rem,var(--w,8rem))",
    });
    expect(narrow(136)).toEqual({
      "--row-cell-narrow": "min(8.5rem,var(--w,8.5rem))",
      "--row-cell-wide": "min(8.5rem,var(--w,8.5rem))",
    });
  });
});

describe("tableFit sideways", () => {
  const vars = (type: Type, room = 900, minWidth?: number) =>
    sideways([{ property: property(type, minWidth), room }]).columns[0]?.vars ?? {};

  it("keeps every column", () => {
    expect(sideways(columns(20, 900)).columns.every(({ step }) => step === undefined)).toBe(true);
  });

  it("keeps a text 10rem, an option 14 and a figure whole, and less where they need less", () => {
    expect(vars("text")["--row-cell-min"]).toBe("min(10rem,var(--w,10rem))");
    expect(vars("status")["--row-cell-min"]).toBe("min(14rem,var(--w,14rem))");
    expect(vars("number", 303)["--row-cell-min"]).toBe("min(20rem,var(--w,20rem))");
    expect(vars("text", 103)["--row-cell-min"]).toBe("min(7.5rem,var(--w,7.5rem))");
  });

  it("holds an option to 14rem, unless it is set or asks for more", () => {
    expect(vars("status")["--row-value-most"]).toBe("calc(var(--w,14rem) - 17px)");
    expect(vars("status", 900, 320)["--row-value-most"]).toBe(
      "calc(var(--w,max(14rem,320px)) - 17px)",
    );
    expect(vars("text")).not.toHaveProperty("--row-value-most");
  });

  it("takes a wish in px beside its own least in rem", () => {
    expect(vars("text", 900, 320)["--row-cell-min"]).toBe(
      "min(max(10rem,320px),var(--w,max(10rem,320px)))",
    );
  });
});

describe("tableTrack", () => {
  it("keeps options whole where the table scrolls sideways, and lets texts give way", () => {
    expect(tableTrack(property("status"), true)).toBe("max-content");
    expect(tableTrack(property("status"), false)).toBe("fit-content(14rem)");
    expect(tableTrack(property("text"), true)).toBe("fit-content(14rem)");
    expect(tableTrack(property("number"), false)).toBe("max-content");
  });
});
