import { describe, expect, it } from "vitest";

import { ribbonPath } from "./ribbon";

describe("a ribbon", () => {
  it("leaves and arrives level, its handles half the way across", () => {
    expect(ribbonPath({ x0: 0, x1: 1000, y0: 50, y1: 150, width: 20 })).toBe(
      "M0 40C500 40 500 140 1000 140L1000 160C500 160 500 60 0 60Z",
    );
  });

  it("reaches its handles as far as `bend` says", () => {
    expect(ribbonPath({ x0: 0, x1: 400, y0: 10, y1: 10, width: 4 }, 0.25)).toBe(
      "M0 8C100 8 300 8 400 8L400 12C300 12 100 12 0 12Z",
    );
  });

  it("writes two decimals at most, and no minus zero", () => {
    expect(ribbonPath({ x0: 0, x1: 1000 / 3, y0: 0.333_333, y1: -0.001, width: 0 })).toBe(
      "M0 0.33C166.67 0.33 166.67 0 333.33 0L333.33 0C166.67 0 166.67 0.33 0 0.33Z",
    );
  });

  it("is a line, not an inside-out band, where the width is below zero", () => {
    expect(ribbonPath({ x0: 0, x1: 10, y0: 5, y1: 5, width: -4 })).toBe(
      "M0 5C5 5 5 5 10 5L10 5C5 5 5 5 0 5Z",
    );
  });
});
