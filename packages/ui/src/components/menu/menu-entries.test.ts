import { describe, expect, it } from "vitest";

import { menuEntryRules } from "./menu-entries";

describe("menuEntryRules", () => {
  it("draws a rule wherever the group changes from one entry to the next", () => {
    const entries = [{ group: 0 }, { group: 0 }, { group: 1 }, { group: 2 }, { group: 2 }];
    expect(menuEntryRules(entries)).toEqual(["none", "none", "all", "all", "none"]);
  });

  it("draws none in an empty list, a list of one, or a list without groups", () => {
    expect(menuEntryRules([])).toEqual([]);
    expect(menuEntryRules([{ group: "a" }])).toEqual(["none"]);
    expect(menuEntryRules([{}, {}, {}])).toEqual(["none", "none", "none"]);
  });

  it("tells groups apart by value, so a group may be a name or a number", () => {
    expect(menuEntryRules([{ group: "ablage" }, { group: "ablage" }, { group: "gefahr" }])).toEqual(
      ["none", "none", "all"],
    );
    // 1 and "1" are two groups, as an entry without a group is one of its own.
    expect(menuEntryRules([{ group: 1 }, { group: "1" }, {}])).toEqual(["none", "all", "all"]);
  });

  it("starts a new group where one comes back after another", () => {
    const entries = [{ group: 0 }, { group: 1 }, { group: 0 }];
    expect(menuEntryRules(entries)).toEqual(["none", "all", "all"]);
  });

  it("keeps a touch-only row inside its group without a rule of its own", () => {
    const entries = [{ group: 0, touchOnly: true }, { group: 0 }, { group: 1 }];
    expect(menuEntryRules(entries)).toEqual(["none", "none", "all"]);
  });

  it("draws the rule after a group of touch-only rows only on a touch screen", () => {
    // With a pointer, "Auswählen" is hidden, and a rule above "Öffnen" would stand first.
    const entries = [{ group: 0, touchOnly: true }, { group: 1 }, { group: 1 }];
    expect(menuEntryRules(entries)).toEqual(["none", "touch", "none"]);
  });

  it("draws the rule before a group of touch-only rows only on a touch screen", () => {
    // With a pointer, the middle group is hidden: one rule stays, not two in a row.
    const entries = [{ group: 0 }, { group: 1, touchOnly: true }, { group: 2 }];
    expect(menuEntryRules(entries)).toEqual(["none", "touch", "all"]);
  });

  it("draws no rule a pointer would see at the end, after the last visible group", () => {
    const entries = [{ group: 0 }, { group: 1, touchOnly: true }, { group: 2, touchOnly: true }];
    expect(menuEntryRules(entries)).toEqual(["none", "touch", "touch"]);
  });

  it("takes `touchOnly: false` for a row every screen shows", () => {
    const entries = [{ group: 0, touchOnly: false }, { group: 1 }, { group: 2, touchOnly: false }];
    expect(menuEntryRules(entries)).toEqual(["none", "all", "all"]);
  });
});
