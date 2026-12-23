import { describe, expect, it } from "vitest";

import type { DatabaseProperty } from "../types";
import { hasTimeAsked, needsTime, startAt, startOn, timesTaken } from "./calendar-rules";

const DATE: DatabaseProperty = { id: "termin", label: "Termin", type: "date" };

describe("needsTime", () => {
  it("is asked only of a date whose values have times", () => {
    expect(needsTime({ ...DATE, time: true, timeRequired: true })).toBe(true);
    expect(needsTime({ ...DATE, timeRequired: true })).toBe(false);
    expect(needsTime({ ...DATE, time: true })).toBe(false);
    expect(needsTime({ id: "ort", label: "Ort", type: "text" })).toBe(false);
  });

  it("refuses a day alone, and nothing else", () => {
    const required: DatabaseProperty = { ...DATE, time: true, timeRequired: true };
    const timed = "2026-12-18T07:00";
    expect(hasTimeAsked(required, "2026-12-21", timed)).toBe(false);
    expect(hasTimeAsked(required, "2026-12-21T09:30", timed)).toBe(true);
    expect(hasTimeAsked({ ...DATE, time: true }, "2026-12-21", timed)).toBe(true);
    // Where there is no time yet, none is asked for.
    expect(hasTimeAsked(required, "2026-12-21", "2026-12-18")).toBe(true);
    expect(hasTimeAsked(required, "2026-12-21", null)).toBe(true);
  });
});

describe("startAt", () => {
  const day = "2026-12-17";
  const timed: DatabaseProperty = { ...DATE, time: true };
  const all = () => true;

  it("takes the quarter hour of a column, and the day where the property holds no times", () => {
    expect(startAt(timed, { day, row: 38, strip: false }, all)).toBe("2026-12-17T09:30");
    expect(startAt(DATE, { day, row: 38, strip: false }, all)).toBe(day);
  });

  it("takes the day alone in a month and in the strip, but not where each has its time", () => {
    const required: DatabaseProperty = { ...timed, timeRequired: true };
    expect(startAt(timed, { day, row: null, strip: true }, all)).toBe(day);
    expect(startAt(required, { day, row: null, strip: false }, all)).toBe(day);
    expect(startAt(required, { day, row: null, strip: true }, all)).toBeNull();
  });

  it("is nothing where the page takes none", () => {
    const fromTen = (at: string) => at >= "2026-12-17T10:00";
    expect(startAt(timed, { day, row: 39, strip: false }, fromTen)).toBeNull();
    expect(startAt(timed, { day, row: 40, strip: false }, fromTen)).toBe("2026-12-17T10:00");
    expect(startAt(timed, { day, row: null, strip: false }, fromTen)).toBeNull();
  });
});

describe("startOn", () => {
  const day = "2026-12-17";
  const required: DatabaseProperty = { ...DATE, time: true, timeRequired: true };

  it("is the day alone where no time is asked for", () => {
    expect(startOn({ ...DATE, time: true }, day, () => true)).toBe(day);
    expect(startOn(DATE, day, () => false)).toBeNull();
  });

  it("is a time from nine on where each value has one, else the last before it", () => {
    expect(startOn(required, day, () => true)).toBe(`${day}T09:00`);
    expect(startOn(required, day, (at) => at >= `${day}T10:40`)).toBe(`${day}T10:45`);
    expect(startOn(required, day, (at) => at < `${day}T08:00`)).toBe(`${day}T07:45`);
    expect(startOn(required, day, () => false)).toBeNull();
  });
});

describe("timesTaken", () => {
  const day = "2026-12-17";

  it("names no limit where every time is taken", () => {
    expect(timesTaken(day, () => true)).toEqual({ min: undefined, max: undefined });
  });

  it("finds the first and the last time to the minute", () => {
    expect(timesTaken(day, (at) => at >= `${day}T10:41`)).toEqual({ min: "10:41" });
    expect(timesTaken(day, (at) => at <= `${day}T18:05`)).toEqual({ max: "18:05" });
    expect(timesTaken(day, (at) => at >= `${day}T08:00` && at < `${day}T18:00`)).toEqual({
      min: "08:00",
      max: "17:59",
    });
  });

  it("finds the last minutes of a day, and none where there is none", () => {
    expect(timesTaken(day, (at) => at >= `${day}T23:52`)).toEqual({ min: "23:52" });
    expect(timesTaken(day, () => false)).toBeNull();
  });
});
