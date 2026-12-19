import { describe, expect, it } from "vitest";

import { type DatabaseViewConfig, databaseViewOf } from "./types";

const VIEWS: readonly DatabaseViewConfig[] = [
  { id: "eingang", type: "list", label: "Eingang" },
  { id: "tafel", type: "board", label: "Tafel", groupBy: "status" },
];

describe("databaseViewOf", () => {
  it("takes the view asked for", () => {
    expect(databaseViewOf("tafel", VIEWS, "alle")).toBe("tafel");
    expect(databaseViewOf("eingang", VIEWS, "alle")).toBe("eingang");
    const made = [...VIEWS, { id: "neu", type: "list", label: "Neu" } as const];
    expect(databaseViewOf("neu", made, "alle")).toBe("neu");
  });

  it("falls back to the first view when the one asked for is missing", () => {
    expect(databaseViewOf("unsinn", VIEWS, "alle")).toBe("eingang");
    expect(databaseViewOf(undefined, VIEWS, "alle")).toBe("eingang");
    expect(databaseViewOf("", VIEWS, "alle")).toBe("eingang");
    // The view asked for was removed: the first that is left.
    expect(databaseViewOf("eingang", VIEWS.slice(1), "alle")).toBe("tafel");
  });

  it("takes the fallback only while there is no view", () => {
    expect(databaseViewOf("tafel", [], "alle")).toBe("alle");
    expect(databaseViewOf(undefined, [], "eingang")).toBe("eingang");
  });
});
