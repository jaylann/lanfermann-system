import { createElement, Fragment } from "react";
import { describe, expect, it } from "vitest";

import { holdsEntries } from "./item-menu";

const entry = createElement("span", null, "Link kopieren");

describe("holdsEntries", () => {
  it("finds nothing in nothing", () => {
    expect(holdsEntries(null)).toBe(false);
    expect(holdsEntries(undefined)).toBe(false);
    expect(holdsEntries(false)).toBe(false);
    expect(holdsEntries("")).toBe(false);
  });

  it("finds nothing in a fragment of nothing, also nested", () => {
    expect(holdsEntries(createElement(Fragment))).toBe(false);
    expect(holdsEntries(createElement(Fragment, null, false, null))).toBe(false);
    expect(holdsEntries(createElement(Fragment, null, createElement(Fragment)))).toBe(false);
    expect(holdsEntries([null, false, ""])).toBe(false);
  });

  it("finds an entry alone, in a fragment, or in a list", () => {
    expect(holdsEntries(entry)).toBe(true);
    expect(holdsEntries(createElement(Fragment, null, false, entry))).toBe(true);
    expect(holdsEntries([null, entry])).toBe(true);
  });
});
