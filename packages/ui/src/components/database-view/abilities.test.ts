import { describe, expect, it } from "vitest";

import { may, resolveAbilities, takenBy } from "./abilities";
import { allAbilities } from "./database-view-context";
import type { DatabaseItem } from "./types";

const own: DatabaseItem = {
  id: "eigener",
  title: "Rechnungen ablegen",
  values: { origin: "user" },
};
const system: DatabaseItem = {
  id: "system",
  title: "Postfach leeren",
  values: { origin: "system" },
};
const items = [own, system];
const notSystem = (item: DatabaseItem) => item.values.origin !== "system";

describe("may", () => {
  it("answers a plain ability for every record", () => {
    expect(may(allAbilities, "delete", system)).toBe(true);
    expect(may({ ...allAbilities, delete: false }, "delete", own)).toBe(false);
  });

  it("asks the page's test about the record", () => {
    const can = { ...allAbilities, delete: notSystem };
    expect(may(can, "delete", own)).toBe(true);
    expect(may(can, "delete", system)).toBe(false);
  });

  it("gives nothing a test decides to a record that is not there", () => {
    expect(may({ ...allAbilities, rename: notSystem }, "rename", undefined)).toBe(false);
    expect(may(allAbilities, "rename", undefined)).toBe(true);
  });
});

describe("takenBy", () => {
  it("keeps every target where the ability holds for all", () => {
    expect(takenBy(allAbilities, "delete", ["system", "eigener"], items)).toEqual([
      "system",
      "eigener",
    ]);
  });

  it("keeps none where the ability is off", () => {
    expect(takenBy({ ...allAbilities, duplicate: false }, "duplicate", ["eigener"], items)).toEqual(
      [],
    );
  });

  it("keeps only the targets the test takes, in their order", () => {
    const can = { ...allAbilities, delete: notSystem };
    const third: DatabaseItem = { id: "dritter", title: "Belege prüfen", values: {} };
    expect(takenBy(can, "delete", ["dritter", "system", "eigener"], [...items, third])).toEqual([
      "dritter",
      "eigener",
    ]);
  });

  it("leaves out an id whose record is gone where a test decides", () => {
    expect(takenBy({ ...allAbilities, delete: notSystem }, "delete", ["weg"], items)).toEqual([]);
  });
});

describe("resolveAbilities", () => {
  it("fills in what the page leaves out, views only where it keeps them", () => {
    expect(resolveAbilities(undefined, false)).toEqual({ ...allAbilities, views: false });
    expect(resolveAbilities({ views: true }, false).views).toBe(true);
  });

  it("keeps the page's test itself, so the one just given is the one asked", () => {
    // A test over the page's state: the page locks a record and hands a new test.
    const before = (item: DatabaseItem) => item.id !== "";
    const locked = new Set(["system"]);
    const after = (item: DatabaseItem) => !locked.has(item.id);
    expect(resolveAbilities({ delete: before }, false).delete).toBe(before);
    const next = resolveAbilities({ delete: after }, false);
    expect(next.delete).toBe(after);
    expect(takenBy(next, "delete", ["eigener", "system"], items)).toEqual(["eigener"]);
  });
});
