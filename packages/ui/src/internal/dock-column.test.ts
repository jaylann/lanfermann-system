import { describe, expect, it } from "vitest";

import { dockPlaces } from "./dock";
import { columnEdges } from "./dock-column";

describe("columnEdges", () => {
  it("is the box the part stands in", () => {
    // A view beside a 256px sidebar in a 1290px window.
    expect(columnEdges({ left: 280, right: 1266 }, null, 1290)).toEqual({ left: 280, width: 986 });
  });

  it("ends where a pane beside the content begins", () => {
    expect(columnEdges({ left: 16, right: 1274 }, 930, 1290)).toEqual({ left: 16, width: 914 });
  });

  it("ignores a pane that has not opened yet, standing at the box's edge or beyond", () => {
    expect(columnEdges({ left: 16, right: 1274 }, 1274, 1290)).toEqual({ left: 16, width: 1258 });
    expect(columnEdges({ left: 16, right: 1274 }, 1300, 1290)).toEqual({ left: 16, width: 1258 });
  });

  it("keeps to the window, so the part never centres on what lies outside it", () => {
    expect(columnEdges({ left: -40, right: 1400 }, null, 1290)).toEqual({ left: 0, width: 1290 });
  });

  it("is never less than nothing", () => {
    expect(columnEdges({ left: 400, right: 1200 }, 300, 1290)).toEqual({ left: 400, width: 0 });
  });
});

describe("the column place", () => {
  it("stands at the window's foot, across the written edges or the whole window", () => {
    expect(dockPlaces.column).toContain("fixed");
    expect(dockPlaces.column).toContain("bottom-0");
    expect(dockPlaces.column).toContain("left-[var(--dock-column-left,0px)]");
    expect(dockPlaces.column).toContain("w-[var(--dock-column-width,100%)]");
  });
});
