import { describe, expect, test } from "vitest";

import { clampPaneWidth, isResetKey, lengthInRem, widestPane, widthAfterKey } from "./pane-width";

const BOUNDS = { min: 20, max: 48 };

describe("a resized pane's width", () => {
  test("stays inside its bounds, and at its least where the window leaves no room", () => {
    expect(clampPaneWidth(30, BOUNDS)).toBe(30);
    expect(clampPaneWidth(12, BOUNDS)).toBe(20);
    expect(clampPaneWidth(90, BOUNDS)).toBe(48);
    expect(clampPaneWidth(30, { min: 20, max: 14 })).toBe(20);
  });

  test("leaves the content its room and the gutter", () => {
    expect(widestPane(80, 30, 1.5)).toBe(48.5);
    expect(widestPane(80, 30, 2)).toBe(48);
  });

  test("reads a length written in rem or px, and nothing else", () => {
    expect(lengthInRem("1.5rem", 16)).toBe(1.5);
    expect(lengthInRem(" 24px ", 16)).toBe(1.5);
    expect(lengthInRem(".5rem", 16)).toBe(0.5);
    expect(lengthInRem("calc(1rem + 2px)", 16)).toBeUndefined();
    expect(lengthInRem("", 16)).toBeUndefined();
  });

  test("follows the grip's keys: Left widens, Right narrows, Home and End jump", () => {
    const now = { width: 30, bounds: BOUNDS };
    const plain = { shiftKey: false, altKey: false, ctrlKey: false, metaKey: false };
    const after = (key: string, held: Partial<typeof plain> = {}) =>
      widthAfterKey({ key, ...plain, ...held }, now);
    expect(after("ArrowLeft")).toBe(31);
    expect(after("ArrowRight")).toBe(29);
    expect(after("ArrowLeft", { shiftKey: true })).toBe(34);
    expect(after("Home")).toBe(20);
    expect(after("End")).toBe(48);
    expect(after("a")).toBeUndefined();
    // Cmd or Alt with an arrow is the browser's way back: not the grip's.
    expect(after("ArrowLeft", { metaKey: true })).toBeUndefined();
    expect(after("ArrowLeft", { altKey: true })).toBeUndefined();
    expect(isResetKey({ key: "Enter", ...plain })).toBe(true);
    expect(isResetKey({ key: "Enter", ...plain, ctrlKey: true })).toBe(false);
    expect(isResetKey({ key: "End", ...plain })).toBe(false);
  });

  test("turns the arrows round where the page is written from the right", () => {
    const plain = { shiftKey: false, altKey: false, ctrlKey: false, metaKey: false };
    const now = { width: 30, bounds: BOUNDS, rtl: true };
    expect(widthAfterKey({ key: "ArrowRight", ...plain }, now)).toBe(31);
    expect(widthAfterKey({ key: "ArrowLeft", ...plain }, now)).toBe(29);
  });
});
