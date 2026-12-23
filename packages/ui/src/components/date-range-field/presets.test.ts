import { describe, expect, it } from "vitest";

import { chosenPreset, lastDays, presetId, presetOf } from "./presets";

describe("presets", () => {
  it("counts the last days with today", () => {
    expect(lastDays(7).range("2026-11-21")).toEqual({ from: "2026-11-15", to: "2026-11-21" });
    expect(lastDays(28).range("2026-11-21")).toEqual({ from: "2026-10-25", to: "2026-11-21" });
    expect(lastDays(90).range("2026-11-21")).toEqual({ from: "2026-08-24", to: "2026-11-21" });
    expect(lastDays(1).range("2026-11-21")).toEqual({ from: "2026-11-21", to: "2026-11-21" });
  });

  it("counts days across the change to summer time and the turn of the year", () => {
    expect(lastDays(7).range("2026-04-01")).toEqual({ from: "2026-03-26", to: "2026-04-01" });
    expect(lastDays(7).range("2027-01-03")).toEqual({ from: "2026-12-28", to: "2027-01-03" });
  });

  it("is named in German unless named otherwise", () => {
    expect(lastDays(28).label).toBe("Letzte 28 Tage");
    expect(lastDays(28, "4 Wochen").label).toBe("4 Wochen");
  });

  it("keeps an id that does not change with the label", () => {
    expect(lastDays(28).id).toBe("last-28");
    expect(lastDays(28, "4 Wochen").id).toBe("last-28");
    expect(lastDays(28, { label: "4 Wochen" })).toMatchObject({ label: "4 Wochen", id: "last-28" });
    expect(lastDays(28, { id: "month" })).toMatchObject({
      label: "Letzte 28 Tage",
      days: 28,
      id: "month",
    });
    expect(lastDays(28, { label: "4 Wochen" }).days).toBeUndefined();
  });

  it("reports a preset by its id, its days or its label", () => {
    expect(presetId(lastDays(7))).toBe("last-7");
    expect(presetId(lastDays(7, { id: "week" }))).toBe("week");
    const range = () => ({ from: "2026-11-01", to: "2026-11-30" });
    expect(presetId({ label: "Dieser Monat", range })).toBe("Dieser Monat");
    expect(presetId({ label: "Dieser Monat", range, id: "this-month" })).toBe("this-month");
    expect(presetId({ label: "Zwei Wochen", range, days: 14 })).toBe("last-14");
    expect(presetId({ label: "", range, id: "" })).toBe("");
  });

  it("knows no range on a day it does not know", () => {
    expect(lastDays(7).range("")).toEqual({ from: "", to: "" });
  });

  it("finds the preset a range is, by its days alone", () => {
    const presets = [lastDays(7), lastDays(28)];
    const today = "2026-11-21";
    expect(presetOf(presets, { from: "2026-10-25", to: "2026-11-21" }, today)?.label).toBe(
      "Letzte 28 Tage",
    );
    expect(
      presetOf(presets, { from: "2026-11-15T09:00", to: "2026-11-21T17:00" }, today)?.label,
    ).toBe("Letzte 7 Tage");
    expect(presetOf(presets, { from: "2026-11-14", to: "2026-11-21" }, today)).toBeUndefined();
    expect(presetOf(presets, { from: "2026-10-25", to: "2026-11-21" }, "")).toBeUndefined();
  });
});

describe("the preset a range stands for", () => {
  const today = "2026-11-21";
  const all = { label: "Alles", id: "all", range: () => ({ from: "2024-01-01", to: today }) };
  const twin = { label: "Seit dem Start", id: "start", range: lastDays(28).range };
  const presets = [lastDays(7), lastDays(28), twin, all];
  const month = lastDays(28).range(today);
  const own = { from: "2026-11-03", to: "2026-11-12" };
  const named = (id: string | null | undefined, range = month, on = today) =>
    chosenPreset(presets, id, range, on)?.id;

  it("is the one the page names, whatever its days are", () => {
    expect(named("all", own)).toBe("all");
    expect(named("last-7", month)).toBe("last-7");
  });

  it("is the named one of two with the same days", () => {
    expect(named("start")).toBe("start");
    expect(named("last-28")).toBe("last-28");
    expect(named(undefined)).toBe("last-28");
  });

  it("is none where the page says so, also where the days are a preset's", () => {
    expect(named(null)).toBeUndefined();
  });

  it("is told by the days with an id no preset has", () => {
    expect(named("gone")).toBe("last-28");
    expect(named("gone", own)).toBeUndefined();
    expect(named("", own)).toBeUndefined();
  });

  it("is known by its id before the day is", () => {
    expect(named("start", month, "")).toBe("start");
    expect(named(undefined, month, "")).toBeUndefined();
  });

  it("is none without a range or without presets", () => {
    expect(named("all", { from: "", to: "" })).toBeUndefined();
    expect(chosenPreset(undefined, "all", month, today)).toBeUndefined();
  });
});
