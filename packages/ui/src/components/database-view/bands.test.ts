import { describe, expect, it, vi } from "vitest";

import { type Band, lighthouseBands } from "@/lib/bands";

import { alwaysSet, bandShown, bandsOf, ownBand } from "./model";
import { HUMIDITY, ROOM_ITEMS, SENSOR } from "./story-bands";
import type { DatabaseItem, DatabaseNumberProperty } from "./types";

const score: DatabaseNumberProperty = {
  id: "wert",
  label: "Wert",
  type: "number",
  bands: lighthouseBands,
};
const item = (wert: number | null, more: DatabaseItem["values"] = {}): DatabaseItem => ({
  id: "a",
  title: "a",
  values: { wert, ...more },
});
/** The band a record is shown in, as a cell asks for it. */
const shown = (property: DatabaseNumberProperty, of: DatabaseItem) =>
  bandShown(property, of.values[property.id], ownBand(property, of))?.key;

describe("the key of a band", () => {
  const keys = (bands: readonly Band[]) => bandsOf({ bands }).map(({ key }) => key);

  it("is its id, or its tone, counted where a tone comes again", () => {
    expect(keys(lighthouseBands)).toEqual(["success", "warning", "danger"]);
    expect(keys([{ tone: "danger" }, { tone: "success" }, { tone: "danger" }])).toEqual([
      "danger",
      "success",
      "danger-2",
    ]);
    expect(keys([{ tone: "danger" }, { id: "danger", tone: "warning" }])).toEqual([
      "danger-2",
      "danger",
    ]);
  });

  it("is one for two ranges with the same id", () => {
    expect(
      keys([
        { id: "aus", upTo: 1, tone: "danger" },
        { id: "aus", from: 9, tone: "danger" },
      ]),
    ).toEqual(["aus", "aus"]);
  });
});

describe("the band a number is shown in", () => {
  it("goes by the number where the record says nothing", () => {
    expect([95, 60, 10].map((wert) => shown(score, item(wert)))).toEqual([
      "success",
      "warning",
      "danger",
    ]);
  });

  it("goes by the record where that says it, against the range", () => {
    const own = { ...score, band: () => "danger" };
    expect(shown(own, item(95))).toBe("danger");
  });

  it("is none for null and for an id the list does not hold", () => {
    expect(shown({ ...score, band: () => null }, item(95))).toBeUndefined();
    expect(shown({ ...score, band: () => "gibt es nicht" }, item(95))).toBeUndefined();
    expect(shown({ ...score, bands: undefined, band: () => "success" }, item(95))).toBeUndefined();
  });

  it("is not asked of a record without a number", () => {
    const band = vi.fn(() => "danger");
    expect(shown({ ...score, band }, item(null))).toBeUndefined();
    expect(shown({ ...score, band }, item(Number.NaN))).toBeUndefined();
    expect(band).not.toHaveBeenCalled();
  });

  it("is none where the record was to be asked and nobody handed its answer over", () => {
    expect(bandShown({ ...score, band: () => "danger" }, 95)).toBeUndefined();
  });

  it("is the worst of three measurements, and asked again of the record as it stands", () => {
    const room = ROOM_ITEMS.find(({ id }) => id === "r2")!;
    expect(shown(HUMIDITY, room)).toBe("schlecht");
    const dried = { ...room, values: { ...room.values, dritte: 0.5 } };
    expect(shown(HUMIDITY, dried)).toBe("gut");
  });
});

describe("a choice that always has a value", () => {
  it("is one the page says so of", () => {
    expect(alwaysSet(SENSOR)).toBe(true);
    expect(alwaysSet({ ...SENSOR, required: undefined } as typeof SENSOR)).toBe(false);
    expect(alwaysSet(score)).toBe(false);
  });
});
