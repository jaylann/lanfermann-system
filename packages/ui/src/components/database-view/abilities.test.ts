import { describe, expect, it } from "vitest";

import {
  firstToCreate,
  may,
  mayCreate,
  resolveAbilities,
  sectionsToCreateIn,
  takenBy,
} from "./abilities";
import { allAbilities } from "./database-view-context";
import { type DatabaseSection, NO_VALUE } from "./model";
import type { DatabaseGroup, DatabaseItem, DatabaseProperty } from "./types";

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

describe("may move", () => {
  it("is every record's unless the page says, or asks per record", () => {
    expect(may(resolveAbilities(undefined, false), "move", system)).toBe(true);
    const can = resolveAbilities({ move: notSystem }, false);
    expect(may(can, "move", own)).toBe(true);
    expect(may(can, "move", system)).toBe(false);
  });
});

describe("mayCreate", () => {
  it("answers a plain ability for every group and for none", () => {
    expect(mayCreate(allAbilities, null)).toBe(true);
    expect(mayCreate({ create: false }, { property: "status", value: "wartet" })).toBe(false);
  });

  it("asks the page's test about the group, the empty one and none", () => {
    const create = (group: DatabaseGroup | null) =>
      group?.property !== "status" || group.value === "wartet";
    expect(mayCreate({ create }, { property: "status", value: "wartet" })).toBe(true);
    expect(mayCreate({ create }, { property: "status", value: "fehler" })).toBe(false);
    expect(mayCreate({ create }, { property: "status", value: null })).toBe(false);
    expect(mayCreate({ create }, { property: "wer", value: "maria" })).toBe(true);
    expect(mayCreate({ create }, null)).toBe(true);
  });
});

describe("firstToCreate", () => {
  const section = (value: string | null, held: DatabaseItem[] = []): DatabaseSection => ({
    key: value ?? "",
    group: { property: "status", value },
    items: held,
  });
  const sections = [section(null, [own]), section("fehler", [own]), section("wartet")];

  it("takes a preferred group first, and any other where there is none", () => {
    const holds = (entry: DatabaseSection) => entry.items.length > 0;
    expect(firstToCreate(allAbilities, sections, (entry) => entry.key !== "")?.key).toBe("fehler");
    expect(firstToCreate(allAbilities, sections.slice(2), holds)?.key).toBe("wartet");
    expect(firstToCreate(allAbilities, sections)).toBe(sections[0]);
  });

  it("passes over the groups the test refuses", () => {
    const create = (group: DatabaseGroup | null) => group?.value === "wartet";
    expect(firstToCreate({ create }, sections, (entry) => entry.items.length > 0)?.key).toBe(
      "wartet",
    );
    expect(firstToCreate({ create }, sections.slice(0, 2))).toBeUndefined();
    expect(firstToCreate({ create: false }, sections)).toBeUndefined();
  });
});

describe("sectionsToCreateIn", () => {
  const status: DatabaseProperty = {
    id: "status",
    label: "Status",
    type: "status",
    options: [{ id: "wartet", label: "Wartet" }],
  };
  const waiting: DatabaseItem = { id: "a", title: "Belege", values: { status: "wartet" } };
  const keys = (create: boolean | ((group: DatabaseGroup | null) => boolean), hidden?: string[]) =>
    sectionsToCreateIn({ create }, [waiting], [status], {
      groupBy: "status",
      hiddenGroups: hidden,
    }).sections.map((section) => section.key);

  it("keeps the empty group without a value where a record can begin only there", () => {
    expect(keys((group) => group?.value === null)).toEqual([NO_VALUE, "wartet"]);
  });

  it("leaves it out where another group takes one, or none does", () => {
    expect(keys(true)).toEqual(["wartet"]);
    expect(keys(true, ["wartet"])).toEqual([]);
    expect(keys(() => true)).toEqual(["wartet"]);
    expect(keys(() => false)).toEqual(["wartet"]);
    expect(keys((group) => group?.value === null, [NO_VALUE])).toEqual(["wartet"]);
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
