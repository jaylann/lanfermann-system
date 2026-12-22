import { describe, expect, it } from "vitest";

import type { DatabaseItem, DatabaseNumberProperty } from "./types";
import { detailsOf } from "./value-details";

const sum: DatabaseNumberProperty = { id: "umsatz", label: "Umsatz", type: "number" };
const item: DatabaseItem = { id: "markt", title: "Marktplatz", values: { umsatz: 2244.7 } };

describe("detailsOf", () => {
  it("asks the property with the record", () => {
    expect(detailsOf({ ...sum, details: ({ title }) => `Kasse ${title}` }, item)).toBe(
      "Kasse Marktplatz",
    );
  });

  it("is nothing where the record has none, however the page says so", () => {
    for (const none of [null, undefined, false, "", []]) {
      expect(detailsOf({ ...sum, details: () => none }, item)).toBeNull();
    }
    expect(detailsOf(sum, item)).toBeNull();
    expect(detailsOf({ id: "plan", label: "Plan", type: "url" }, item)).toBeNull();
  });
});
