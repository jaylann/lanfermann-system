import { describe, expect, it } from "vitest";

import { keyboardInset } from "./keyboard-inset";

describe("keyboardInset", () => {
  it("is what lies below the visible part of the page", () => {
    // An iPhone 14: 844px of layout, 336px of keyboard.
    expect(keyboardInset({ layoutHeight: 844, height: 508, offsetTop: 0, scale: 1 })).toBe(336);
  });

  it("counts a page panned up under the keyboard", () => {
    expect(keyboardInset({ layoutHeight: 844, height: 508, offsetTop: 120, scale: 1 })).toBe(216);
  });

  it("is nothing without a keyboard, and never less than nothing", () => {
    expect(keyboardInset({ layoutHeight: 844, height: 844, offsetTop: 0, scale: 1 })).toBe(0);
    expect(keyboardInset({ layoutHeight: 844, height: 860, offsetTop: 0, scale: 1 })).toBe(0);
  });

  it("lifts nothing while the page is zoomed in by a pinch", () => {
    expect(keyboardInset({ layoutHeight: 844, height: 400, offsetTop: 200, scale: 2 })).toBe(0);
  });
});
